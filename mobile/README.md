# Pulse for iOS

An Expo + React Native + TypeScript client for Pulse. It talks to the same FastAPI
backend as the web app, so an account, its posts, follows, notifications and direct
messages are shared between the phone and the browser.

The web app in `../frontend` is unchanged and keeps its own Vite build and Vercel
deployment. Nothing in this folder is imported by it.

## Requirements

- Node 20 or newer and npm
- For running on a phone: the **Expo Go** app (App Store) and the same Wi-Fi network
- For cloud iOS builds: a free Expo account, and for installing on your own iPhone
  a paid Apple Developer Program membership (see [Installing on an iPhone](#installing-on-an-iphone))
- No Mac and no Xcode are needed for anything below

## Project structure

```
mobile/
├── app/                        Expo Router routes (file based)
│   ├── _layout.tsx             Root stack, auth gate, theme
│   ├── (auth)/                 Signed-out screens
│   │   ├── login.tsx
│   │   ├── register.tsx
│   │   ├── forgot-password.tsx
│   │   └── reset-password.tsx
│   ├── (tabs)/                 Signed-in tab bar
│   │   ├── index.tsx           Home feed (Following / Everyone)
│   │   ├── explore.tsx         Search, trending hashtags, popular people
│   │   ├── notifications.tsx   Alerts
│   │   ├── messages.tsx        Conversation list
│   │   └── profile.tsx         Your profile and your posts
│   ├── compose.tsx             New post modal
│   ├── post/[id].tsx           Post detail and replies
│   ├── user/[username].tsx     Someone else's profile, follow and message
│   ├── messages/[id].tsx       Conversation thread
│   ├── search.tsx              Search posts and people
│   └── +not-found.tsx
├── src/
│   ├── components/             Avatar, PostCard, MediaGallery, ProfileHeader,
│   │                           UserRow, FollowButton, ComposeFab, shared UI states
│   ├── context/AuthContext.tsx Session state, sign in, sign up, sign out
│   ├── lib/
│   │   ├── api.ts              Every request to the backend
│   │   ├── storage.ts          Token and cached profile storage
│   │   ├── types.ts            Response shapes mirrored from the API
│   │   ├── env.ts              API base URL
│   │   ├── format.ts           Relative time, initials, number shortening
│   │   ├── events.ts           "post created" refresh signal
│   │   └── usePostFeed.ts      Paginated post list hook
│   └── theme.ts                Light and dark palettes matching the web design
├── assets/                     App icon, splash, Android adaptive icon
├── app.config.ts               Expo config (bundle id, plugins, Info.plist strings)
├── eas.json                    EAS build and submit profiles
├── babel.config.js
├── tsconfig.json               Strict mode, `@/*` maps to `src/*`
└── .env.example
```

Screens live in `app/` because Expo Router treats that folder as the route table.
Everything else lives in `src/` so the route tree stays readable.

## Configuration

### API origin

`EXPO_PUBLIC_API_URL` sets the backend origin. When it is unset the app falls back to
the production API, `https://pulse-api-y16m.onrender.com`, so a build always points
somewhere real. The value is inlined at build time, so changing it requires a rebuild.

```bash
cp .env.example .env.local          # then edit if needed
```

`EXPO_PUBLIC_*` values are compiled into the JavaScript bundle. They are not secrets:
never put an API key or password in one.

The `preview` and `production` EAS profiles set the correct production URL themselves,
so cloud builds do not depend on a local `.env.local`.

### Bundle identifiers and metadata

`app.config.ts` holds the app name (`Pulse`), iOS bundle identifier
(`com.joshdev20.pulse`), build number, orientation, icon, splash screen, URL scheme
(`pulse://`) and the photo, camera and microphone permission strings iOS shows in its
dialogs. The bundle identifier can be overridden with `IOS_BUNDLE_IDENTIFIER` when
building under a different Apple team.

`ios.config.usesNonExemptEncryption` is `false` because the app only uses standard
HTTPS. That answers App Store Connect's export compliance question once instead of on
every upload.

### Secrets

There are no credentials in this folder and there should never be.

- Apple ID, app-specific password, Apple Team ID and signing certificates are stored
  by EAS on Expo's servers, never in the repo. `.gitignore` also blocks `*.p8`,
  `*.p12`, `*.mobileprovision`, `*.key` and `credentials.json` in case one is exported.
- `expo.dev` login is done by you with `npx eas-cli login`. Nothing is written to the
  repository.
- `EXPO_TOKEN` is only needed for CI. Set it as a repository or EAS secret.

## Authentication

- Sign in with the same username/email and password as the web app. Logging in on the
  phone does not sign you out on the web.
- The JWT is stored with `expo-secure-store`, which is the iOS Keychain, marked
  `WHEN_UNLOCKED_THIS_DEVICE_ONLY` so it is not copied to another device by a backup.
  On the web preview it falls back to local storage; that build is only used for
  layout checks.
- A cached copy of your profile is kept in AsyncStorage so a cold start paints
  immediately. The token stays the source of truth: a `401` from `/api/auth/me` clears
  the session, while an offline start keeps the cached profile on screen.
- Password reset works from the login screen. The emailed link opens the web app;
  the phone can also finish the reset by pasting the token.

## What the app does

The phone app mirrors the web client screen for screen.

- **Feed**: Everyone (the default) and Following, posts with photos, GIFs, video and
  audio, reposts, likes, replies, view counts, translation, share sheet.
- **Post detail**: threaded replies, reply composer, media viewer.
- **People**: profiles with cover, avatar, bio, links, follow counts, follow/unfollow,
  followers and following lists, message button, share.
- **Explore and search**: trending hashtags, popular people, search across posts,
  people and tags.
- **Alerts**: likes, replies, follows, mentions and announcements, mark all read.
- **Chat**: conversation list with unread counts and call previews, threads with text,
  photos, video, voice notes (animated waveform), stickers, replies, likes, edit,
  forward, delete, and call entries. The thread header carries voice and video call
  buttons. Threads poll while open, mark themselves read, and keep the newest message
  in view when the keyboard opens.
- **Settings**: display name, bio, location, website, avatar and cover upload, avatar
  colour, light/dark/system appearance, a push notification toggle, sign out.
- **Admin console** for administrators: stats overview, user search with ban, unban,
  verify, promote and delete, plus post and reply moderation.

Two things stop short of the web app, on purpose:

- **Calls** are WebRTC, which needs a native module that Expo Go cannot load. The call
  buttons in a thread therefore open a sheet that says so and offers the web link, so
  the call still happens from the same account. Wiring `react-native-webrtc` into the
  installed build is what would make them dial from the phone.
- **Push notifications** switch on the iOS permission and record the choice per
  account, but delivery needs the API to hold a device token and send through Expo's
  push service. Until that exists the app polls for new activity, as it always has.

## Running it locally

```bash
cd mobile
npm install
npm start
```

Scan the QR code with the iPhone Camera app and open it in Expo Go. The phone must be
on the same Wi-Fi as the computer. `npm run ios` needs a Mac with Xcode and is not
required for anything else here.

If your phone cannot reach the computer, run `npx expo start --tunnel`.

## Checks

```bash
npm run typecheck     # tsc --noEmit
npm run doctor        # expo-doctor, all 20 checks
npm run export:web    # Metro bundles every route; catches import and syntax errors
```

`export:web` is the closest thing to a full build that runs without macOS: it compiles
every route and screen with the real Metro bundler. A native iOS build is compiled on
EAS's macOS runners; see below.

## Building for iOS with EAS

The project is already linked to EAS: `app.config.ts` carries the project id and owner
(`@joshdev2355/pulse`), so no `eas init` is needed. Authenticate once, from `mobile/`:

```bash
npx eas-cli@latest login            # your Expo account, interactive
```

For a script or CI, skip the login and export a token instead:

```bash
export EXPO_TOKEN=...               # expo.dev → Access tokens
npx eas-cli@latest build --platform ios --profile preview
```

Everything on the Expo side fits the free plan: 15 iOS builds a month, low-priority
queue, 45-minute timeout. The one thing Expo cannot supply is Apple code signing.

Build profiles in `eas.json`:

| Profile | What it is for | Distribution |
| --- | --- | --- |
| `development` | Dev client with the Metro debugger attached | Internal (registered devices) |
| `preview` | Release build of the app for testing, no dev tools | Internal (registered devices) |
| `production` | App Store build, build number auto-increments | Store |

All three build on the default worker, which the free plan covers.

### Running on a phone with no Apple account (EAS Update)

An EAS Update publishes the JavaScript bundle to Expo's CDN, and Expo Go can open a
published update directly. That puts the real app on an iPhone with no signing, no
build and no Apple account:

```
exp://u.expo.dev/7123adbb-d332-4fc6-be85-c17d97c6ca30?channel-name=main&runtime-version=exposdk:58.0.0
```

Open Expo Go, choose **Enter URL manually**, paste that, and the app loads. The link is
shareable — anyone with Expo Go can open it — and it does not expire. It always serves
the newest update published to the `main` branch.

Publish a new version of it after changing code:

```bash
npx eas-cli@latest update --branch main --platform ios --environment preview --message "what changed"
```

Two limits worth knowing. The link tracks the project's SDK: `runtimeVersion.policy` is
`sdkVersion`, so when Expo Go moves to a newer SDK the project must be upgraded and
republished. And an update is JavaScript only — it cannot add or change native modules,
which is what a build is for.

### The one paid prerequisite

An iPhone will not run an app that Apple has not signed, so an internal build needs a
**paid Apple Developer Program membership** (99 USD/year). With a free Apple ID, Apple
only signs apps through Xcode on a Mac, for seven days at a time, and EAS cannot use
that. Expo's own tooling, from the build to the install page, is free.

Without the membership the app can still run on the phone through Expo Go (`npm start`),
and the web app can be added to the home screen from Safari. Neither is an installed
native app.

Build the app for your own phone:

```bash
npx eas-cli@latest build --platform ios --profile preview
```

EAS asks for your Apple ID the first time, creates or reuses the App ID and
provisioning profile, builds on a macOS runner and gives you a URL. The build takes
roughly 10–20 minutes. Follow progress in the terminal or on expo.dev.

Build for the App Store:

```bash
npx eas-cli@latest build --platform ios --profile production
```

### Installing on an iPhone

There are two practical routes.

**1. Expo Go, no build at all.** `npm start`, scan the QR code. Best for trying the app
today. It needs the computer running the dev server.

**2. A real installed app, via an internal build.** This is what
`--profile preview` produces. It requires a **paid Apple Developer Program membership**
because installing outside the App Store uses an ad hoc provisioning profile, and Apple
only issues those to paid accounts; a free Apple ID is limited to 7-day personal-team
builds that EAS does not produce.

With a paid membership:

1. Run the preview build above.
2. Register your iPhone's UDID when EAS offers it (`npx eas-cli@latest device:create`
   also works). EAS emails or shows a link that installs a profile recording the UDID.
3. Open the build URL on the iPhone and install. iOS asks you to trust the developer
   under Settings → General → VPN & Device Management the first time.

The install link works for any device registered on the profile, so you can add family
or testers the same way.

### TestFlight

TestFlight uses the `production` profile and needs the app to exist in App Store
Connect first.

1. Create the app record at [App Store Connect](https://appstoreconnect.apple.com)
   with bundle identifier `com.joshdev20.pulse` (or whatever you set
   `IOS_BUNDLE_IDENTIFIER` to). The bundle identifier must match exactly.
2. Build: `npx eas-cli@latest build --platform ios --profile production`
3. Upload: `npx eas-cli@latest submit --platform ios --profile production`

   `eas submit` asks for your Apple ID and an app-specific password. Create one at
   appleid.apple.com → Sign-In and Security → App-Specific Passwords. It asks once and
   stores it on Expo's servers, not in this repository.

   To avoid the prompts, fill in `submit.production.ios` in `eas.json` with `appleId`,
   `ascAppId` and `appleTeamId`. Those are account identifiers, not secrets, but they
   are personal — add them locally and keep them out of a public commit if you prefer.

4. In App Store Connect, the build appears under TestFlight after Apple processes it
   (usually 5–15 minutes). Add yourself to an internal testing group, then install
   TestFlight on the iPhone and accept the invite. Internal testers do not need review;
   external testers need a short beta review.
5. Every later `build` + `submit` with the `production` profile increments the build
   number automatically (`autoIncrement` in `eas.json`), which is what TestFlight
   requires to accept a new upload.

### Environment variables on EAS

`preview` and `production` pin `EXPO_PUBLIC_API_URL` in `eas.json`. Any other value you
need at build time can be added per profile under `build.<profile>.env`, or as an EAS
environment variable (`npx eas-cli@latest env:create`). Remember that
`EXPO_PUBLIC_*` values are public.

## Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| "Could not reach Pulse" on sign in | The phone cannot reach the API. Check the URL in `.env.local` and the connection. On the web preview this is usually CORS, which does not apply to the native app. |
| Expo Go shows a blank screen | Reload with `r` in the terminal. Run `npm run export:web` to see if a module fails to resolve. |
| `eas build` asks to create a new App ID | Normal the first time. Confirm the bundle identifier matches the one in App Store Connect. |
| Build installs but will not open | The device is not in the provisioning profile. Re-run `npx eas-cli@latest device:create` and rebuild. |
| Photos will not attach | Allow photo access in iOS Settings → Pulse. |
| Feed is empty | A new account follows nobody; switch to **Everyone**, or follow people from **Explore**. |
