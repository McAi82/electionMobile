module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      ["babel-preset-expo", { jsxImportSource: "nativewind" }],
      "nativewind/babel",
    ],
    plugins: [
      // ⚠️ MUST be last in the plugins array
      "react-native-worklets/plugin",
    ],
  };
};