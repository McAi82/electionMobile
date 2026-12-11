const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

// ✅ Allow Metro to bundle the TFLite model file
config.resolver.assetExts.push("tflite");

module.exports = withNativeWind(config, { input: "./global.css" });