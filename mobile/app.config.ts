import type { ConfigContext, ExpoConfig } from 'expo/config'

// Values that differ per machine or per EAS project are read from the
// environment so nothing account-specific is committed. See .env.example.
const IOS_BUNDLE_IDENTIFIER =
  process.env.IOS_BUNDLE_IDENTIFIER?.trim() || 'com.joshdev20.pulse'
const ANDROID_PACKAGE = process.env.ANDROID_PACKAGE?.trim() || 'com.joshdev20.pulse'
const EAS_PROJECT_ID =
  process.env.EAS_PROJECT_ID?.trim() || '7123adbb-d332-4fc6-be85-c17d97c6ca30'
const EAS_OWNER = process.env.EAS_OWNER?.trim() || 'joshdev2355'

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Pulse',
  slug: 'pulse',
  version: '1.0.0',
  orientation: 'portrait',
  scheme: 'pulse',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  backgroundColor: '#08090d',
  primaryColor: '#b8f24a',
  // `sdkVersion` keeps the runtime version in step with Expo Go, so a published
  // update can be opened with exp://u.expo.dev/<projectId> without a build.
  runtimeVersion: { policy: 'sdkVersion' },
  updates: {
    url: `https://u.expo.dev/${EAS_PROJECT_ID}`,
  },
  ...(EAS_OWNER ? { owner: EAS_OWNER } : {}),
  ios: {
    supportsTablet: false,
    bundleIdentifier: IOS_BUNDLE_IDENTIFIER,
    // Set to false so App Store Connect does not ask the export-compliance
    // question on every upload. The app only uses standard HTTPS.
    config: {
      usesNonExemptEncryption: false,
    },
    infoPlist: {
      NSPhotoLibraryUsageDescription:
        'Pulse needs access to your photos so you can attach an image or video to a post or message.',
      NSPhotoLibraryAddUsageDescription:
        'Pulse needs permission to save a photo you chose back to your library.',
      NSCameraUsageDescription:
        'Pulse needs access to your camera so you can take a photo to post.',
      NSMicrophoneUsageDescription:
        'Pulse needs access to your microphone so you can record a voice note.',
    },
  },
  android: {
    package: ANDROID_PACKAGE,
    versionCode: 1,
    adaptiveIcon: {
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundColor: '#08090d',
    },
  },
  web: {
    bundler: 'metro',
    output: 'single',
    favicon: './assets/favicon.png',
  },
  plugins: [
    'expo-router',
    'expo-font',
    'expo-secure-store',
    'expo-image',
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        imageWidth: 160,
        resizeMode: 'contain',
        backgroundColor: '#08090d',
        dark: {
          backgroundColor: '#08090d',
        },
      },
    ],
    'expo-system-ui',
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    eas: { projectId: EAS_PROJECT_ID },
  },
})
