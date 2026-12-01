"""Content-addressed-ish local storage for uploaded media.

Files are written to ``settings.upload_dir`` under a random name. The client
supplied filename and content type are never trusted: the type is derived from
the file's magic bytes and the extension from that derived type, so a caller
cannot land an ``.html`` or ``.svg`` payload in the upload directory.
"""

import os
import secrets
from dataclasses import dataclass

from .config import settings

# Types the platform accepts, mapped to the extension used on disk. This is the
# single source of truth: every `Sniffed` result is built from it, so a type that
# `sniff` can return is by construction one the upload routes accept.
ALLOWED_TYPES: dict[str, str] = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/gif": "gif",
    "image/webp": "webp",
    "video/mp4": "mp4",
    "video/webm": "webm",
    "audio/ogg": "ogg",
    "audio/wav": "wav",
    "audio/mpeg": "mp3",
    "audio/mp4": "m4a",
    "audio/webm": "webm",
    "application/pdf": "pdf",
    "application/zip": "zip",
}

# Magic-byte prefixes, checked in order. Containers that share a prefix are
# resolved before this list is consulted, so `RIFF`, `ftyp` and the EBML magic
# do not appear here.
_SIGNATURES: list[tuple[str, bytes, int]] = [
    # (content_type, magic, offset)
    ("image/jpeg", b"\xff\xd8\xff", 0),
    ("image/png", b"\x89PNG\r\n\x1a\n", 0),
    ("image/gif", b"GIF87a", 0),
    ("image/gif", b"GIF89a", 0),
    ("audio/ogg", b"OggS", 0),
    ("audio/mpeg", b"ID3", 0),
    ("application/pdf", b"%PDF-", 0),
    ("application/zip", b"PK\x03\x04", 0),
]

# How many leading bytes `sniff` may inspect. Most types are decided by the first
# dozen bytes, but telling an audio WebM from a video one means reading into the
# `Tracks` element, and telling an audio MP4 from a video one means reading the
# whole `moov` box, which a faststart file puts first and which grows with the
# clip's length. 64KB covers a `moov` for several minutes of video.
SNIFF_BYTES = 64 * 1024

MAX_IMAGE_BYTES = 8 * 1024 * 1024
MAX_VIDEO_BYTES = 32 * 1024 * 1024
# A voice note is short by nature, so it gets a much smaller ceiling than a
# video: a minute of Opus is under a megabyte, and this bounds what a client
# can push into a database row.
MAX_AUDIO_BYTES = 12 * 1024 * 1024
MAX_FILE_BYTES = 16 * 1024 * 1024


class UnsupportedMedia(Exception):
    """Raised when an upload is not a type the platform accepts."""


@dataclass(frozen=True)
class Sniffed:
    kind: str
    content_type: str
    extension: str


# Major brands that identify an MP4/ISO-BMFF file as audio-only rather than
# video. A voice note recorded in Safari is an `ftyp` box like any MP4, so the
# major brand is the only thing in the header that separates the two. Only the
# audio-specific brands are listed: `isom` and `mp42` are generic containers that
# ordinary MP4 video also uses, so treating them as audio would misclassify
# every uploaded video.
_AUDIO_BRANDS = {b"M4A ", b"M4B ", b"M4P "}

# Boxes worth descending into when hunting for a track handler. Everything else
# at this level (`ftyp`, `mdat`, `free`) holds no track list.
_MP4_CONTAINERS = {b"moov", b"trak", b"mdia"}

# Codec ids in a Matroska/WebM track list. A screen recording or camera clip is
# picture plus sound, so an audio codec on its own says nothing about the file:
# a VP9 video with an Opus track contains `A_OPUS` exactly like a voice note does.
_WEBM_AUDIO_CODECS = (b"A_OPUS", b"A_VORBIS", b"A_AAC", b"A_FLAC")
_WEBM_VIDEO_CODECS = (
    b"V_VP8",
    b"V_VP9",
    b"V_AV1",
    b"V_THEORA",
    b"V_MPEG4/ISO/AVC",
    b"V_MPEGH/ISO/HEVC",
)


def _mp4_track_handlers(buf: bytes) -> tuple[set[bytes], bool]:
    """Track handler types declared by an ISO-BMFF header.

    Each track names its handler in a `hdlr` box — `vide` for picture, `soun`
    for audio — so the handler list is the only reliable answer to "does this
    file have a picture". Searching the header for those four bytes instead
    reads `soun` out of metadata or compressed sample data, and stops at the
    first match rather than at the end of the track list.

    Returns the handler types found, plus whether the `moov` box was cut short
    by the end of `buf`. An incomplete list is not evidence of an audio-only
    file: the video track may simply be past the window.
    """
    handlers: set[bytes] = set()
    incomplete = False

    def walk(start: int, end: int, depth: int) -> None:
        nonlocal incomplete
        pos = start
        while pos < end:
            if pos + 8 > end:
                incomplete = True
                return
            size = int.from_bytes(buf[pos : pos + 4], "big")
            kind = bytes(buf[pos + 4 : pos + 8])
            header = 8
            if size == 1:
                if pos + 16 > end:
                    incomplete = True
                    return
                size = int.from_bytes(buf[pos + 8 : pos + 16], "big")
                header = 16
            elif size == 0:
                # "Runs to the end of the file". Inside a container that means
                # the rest of the container is here; at the top level it means
                # the file ends with this box.
                size = end - pos
                if depth:
                    incomplete = True
            if size < header:
                incomplete = True
                return
            body, stop = pos + header, pos + size
            if stop > end:
                # The box continues past the window. Children already inside it
                # are still readable, but the list they form is not complete.
                # A top-level payload box is the exception: `mdat` running past
                # the window says nothing about the track list that preceded it.
                if kind in _MP4_CONTAINERS and depth < 3:
                    incomplete = True
                    walk(body, end, depth + 1)
                elif depth:
                    incomplete = True
                return
            if kind == b"hdlr" and stop - body >= 12:
                # version/flags, a pre-defined field, then the handler type.
                handlers.add(bytes(buf[body + 8 : body + 12]))
            elif kind in _MP4_CONTAINERS and depth < 3:
                walk(body, stop, depth + 1)
            pos = stop

    walk(0, len(buf), 0)
    return handlers, incomplete


def _is_audio_mp4(head: bytes) -> bool | None:
    """Whether an ISO-BMFF header describes an audio-only file.

    The major brand is not enough on its own. A browser that records with
    `MediaRecorder` writes fragmented MP4 under a generic brand — Safari's voice
    notes are `isom`, exactly like an ordinary video — so a brand-only test
    files every voice note recorded on iOS as a video.

    `None` means the header does not say, either because no track list is in the
    window (a non-faststart file keeps `moov` at the end) or because the one that
    is there was cut off. Callers fall back to the brand rather than guess.
    """
    handlers, incomplete = _mp4_track_handlers(head[:SNIFF_BYTES])
    if b"vide" in handlers:
        return False
    if b"soun" in handlers and not incomplete:
        return True
    return None


def _is_audio_webm(head: bytes) -> bool:
    """Whether a WebM/Matroska header describes an audio-only stream.

    Chrome records voice notes as ``audio/webm`` and screen video as
    ``video/webm``, and both begin with the same EBML magic. The `Tracks`
    element names each track's codec, and a video track is what decides it: a
    picture codec means video no matter how many audio tracks sit beside it.
    Only when no picture codec is present does an audio codec make the file a
    voice note.
    """
    window = head[:SNIFF_BYTES]
    if any(codec in window for codec in _WEBM_VIDEO_CODECS):
        return False
    return any(codec in window for codec in _WEBM_AUDIO_CODECS)


def _sniffed(content_type: str) -> Sniffed:
    """Build a result for a supported content type, rejecting anything else.

    `ALLOWED_TYPES` is consulted here rather than at the call sites, so a
    signature cannot be added without also declaring the type acceptable.
    """
    extension = ALLOWED_TYPES.get(content_type)
    if extension is None:
        raise UnsupportedMedia(f"Unsupported file type: {content_type}")
    return Sniffed(content_type.split("/", 1)[0], content_type, extension)


def sniff(head: bytes) -> Sniffed:
    """Identify an upload from its leading bytes.

    ``head`` should be the file's first ``SNIFF_BYTES`` bytes: most types are
    decided by the first few, but separating an audio WebM from a video one
    means reading into the ``Tracks`` element, which sits further in.
    """
    # RIFF is shared by WebP and WAV; the four bytes at offset 8 pick one.
    if head[:4] == b"RIFF":
        if head[8:12] == b"WEBP":
            return _sniffed("image/webp")
        if head[8:12] == b"WAVE":
            return _sniffed("audio/wav")

    # ISO-BMFF: `ftyp` at offset 4. The major brand at offset 8 says whether
    # this is an audio-only recording or a video, and the track list settles it
    # when the brand is one of the generic ones a recorder writes.
    if head[4:8] == b"ftyp":
        if head[8:12] in _AUDIO_BRANDS:
            return _sniffed("audio/mp4")
        # `None` means no track list in the window: an unfamiliar file is left
        # as a video rather than downgraded to a voice note on no evidence.
        return _sniffed("audio/mp4" if _is_audio_mp4(head) else "video/mp4")

    # EBML: WebM and Matroska share the magic, so the track list decides.
    if head[:4] == b"\x1a\x45\xdf\xa3":
        return _sniffed("audio/webm" if _is_audio_webm(head) else "video/webm")

    for content_type, magic, offset in _SIGNATURES:
        if head[offset : offset + len(magic)] == magic:
            return _sniffed(content_type)

    raise UnsupportedMedia("Unsupported file type")


# Friendly names for the accepted types. This is an override table, not a
# mirror of `ALLOWED_TYPES`: a type with no entry falls back to its subtype, so
# adding one to the allow-list cannot turn this message into a KeyError.
_TYPE_LABELS = {
    "image/jpeg": "JPEG",
    "image/png": "PNG",
    "image/gif": "GIF",
    "image/webp": "WebP",
    "video/mp4": "MP4",
    "video/webm": "WebM",
    "audio/ogg": "Ogg",
    "audio/wav": "WAV",
    "audio/mpeg": "MP3",
    "audio/mp4": "M4A",
    "audio/webm": "WebM audio",
    "application/pdf": "PDF",
    "application/zip": "ZIP",
}


def allowed_types_label() -> str:
    """Human-readable list of accepted types, derived from the allow-list.

    Generated rather than written out at each call site, so adding a supported
    type cannot leave an error message advertising the old set.
    """
    return ", ".join(
        _TYPE_LABELS.get(content_type, content_type.split("/", 1)[-1].upper())
        for content_type in ALLOWED_TYPES
    )


def max_bytes_for(kind: str) -> int:
    if kind == "image":
        return MAX_IMAGE_BYTES
    if kind == "video":
        return MAX_VIDEO_BYTES
    if kind == "audio":
        return MAX_AUDIO_BYTES
    return MAX_FILE_BYTES


def ensure_upload_dir() -> str:
    path = settings.upload_dir
    os.makedirs(path, exist_ok=True)
    return path


def store(data: bytes, extension: str) -> str:
    """Persist ``data`` under a random name and return the stored filename.

    The name is generated locally, so a hostile ``filename`` from the client
    can never influence the path that gets written.
    """
    directory = ensure_upload_dir()
    name = f"{secrets.token_hex(16)}.{extension}"
    path = os.path.join(directory, name)
    # O_EXCL so a name collision can never silently overwrite an existing file.
    handle = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o640)
    with os.fdopen(handle, "wb") as file:
        file.write(data)
    return name


def resolve(stored_name: str) -> str:
    """Map a stored filename to an absolute path, refusing anything else.

    ``stored_name`` always comes from the database rather than the request, but
    the containment check keeps a corrupted row from becoming a traversal.
    """
    directory = os.path.realpath(ensure_upload_dir())
    path = os.path.realpath(os.path.join(directory, stored_name))
    if path != directory and not path.startswith(directory + os.sep):
        raise ValueError("Path escapes the upload directory")
    return path


def delete(stored_name: str) -> None:
    try:
        os.unlink(resolve(stored_name))
    except (FileNotFoundError, ValueError):
        pass
