const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// This tells the bundler that .sql is a valid file type
config.resolver.sourceExts.push('sql');

module.exports = config;