const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const config = getDefaultConfig(__dirname);

config.watchFolders = [
  path.resolve(__dirname, "../../node_modules"),
  path.resolve(__dirname, "../../lib"),
];

config.resolver = config.resolver || {};
config.resolver.blockList = [
  /@scalar[/\\].*_tmp_\d+/,
  /node_modules[/\\]\.pnpm[/\\].*_tmp_\d+/,
];

module.exports = config;
