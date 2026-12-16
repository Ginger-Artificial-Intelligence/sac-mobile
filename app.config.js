// Push notifications need Firebase's config files. Until they are added next to this file, the Firebase
// plugins are left out so the app still builds (it just has no push). See PUSH_NOTIFICATIONS.md.
const fs = require("fs");
const path = require("path");

const has = (file) => fs.existsSync(path.join(__dirname, file));

module.exports = ({ config }) => {
  const android = has("google-services.json");
  const ios = has("GoogleService-Info.plist");

  const plugins = [...(config.plugins || []), ["expo-notifications", { icon: "./assets/images/sac-icon-monochrome.png", color: "#00326b" }]];
  if (android || ios) {
    plugins.push("@react-native-firebase/app", "@react-native-firebase/messaging");
  }
  if (ios) {
    // React Native Firebase's iOS pods need static frameworks
    plugins.push(["expo-build-properties", { ios: { useFrameworks: "static" } }]);
  }

  return {
    ...config,
    plugins,
    android: { ...config.android, ...(android ? { googleServicesFile: "./google-services.json" } : {}) },
    ios: { ...config.ios, ...(ios ? { googleServicesFile: "./GoogleService-Info.plist", bundleIdentifier: config.ios?.bundleIdentifier || "com.alidcoded.sacmobile" } : {}) },
  };
};
