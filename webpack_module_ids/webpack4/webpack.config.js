const path = require('path');
const webpack = require('webpack');
const { PLUGIN, MODULE_IDS } = process.env;
const name = PLUGIN || MODULE_IDS || 'default';
module.exports = {
  mode: 'production',
  context: path.resolve(__dirname, '..'),
  entry: { index: './src/index.js', other: './src/other.js' },
  output: { path: path.resolve(__dirname, 'dist', name), filename: '[name].js' },
  optimization: {
    minimize: false,
    concatenateModules: false,
    ...(MODULE_IDS && { moduleIds: MODULE_IDS }),
  },
  plugins: [
    PLUGIN === 'named' && new webpack.NamedModulesPlugin(),
    PLUGIN === 'hashed' && new webpack.HashedModuleIdsPlugin(),
  ].filter(Boolean),
};
