export default ({ config }) => ({
  "expo": {
    "name": "SiteEstimator",
    "slug": "ssiteestimator",
    "version": "1.0.0",
    "orientation": "portrait",
    "icon": "./assets/images/icon.png",
    "scheme": "mobile",
    "userInterfaceStyle": "automatic",
    "newArchEnabled": true,
    "ios": {
      "supportsTablet": true,
      "bundleIdentifier": "com.usmanbidari.mobile",
      "infoPlist": {
        "ITSAppUsesNonExemptEncryption": false
      },
      "splash": {
      "image": "./assets/splash-icon.png",
      "resizeMode": "contain", // or 'cover'
      "backgroundColor": "#1A1A1A" // The background color of the screen
    },
    },
    "android": {
      "adaptiveIcon": {
        "foregroundImage": "./assets/images/icon.png",
        "backgroundColor": "#ffffff"
      },
      "edgeToEdgeEnabled": true,
      "package": "com.site.site"
    },
    "web": {
      "bundler": "metro",
      "output": "static",
      "favicon": "./assets/images/favicon.png"
    },
    "plugins": [
      "expo-router",
      [
        "expo-splash-screen",
        {
          "image": "./assets/images/splash-icon.png",
          "imageWidth": 200,
          "resizeMode": "contain",
          "backgroundColor": "#ffffff"
        }
      ]
    ],
    "experiments": {
      "typedRoutes": true
    },
    "extra": {
      "router": {},
      clerkPublishableKey: process.env.CLERK_PUBLISHABLE_KEY, 
      "eas": {
        "projectId": "eb0bab1b-4d90-4b07-b112-d2774fbb21c5"
      }
    },
    "owner": "usmanbidari"
  }
}
)