// ============================================================
// 示例：Webpack + React 项目使用 ie-compat-polyfill
// ============================================================

const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const { IeCompatWebpackPlugin } = require('@ie-compat/webpack-plugin');

module.exports = {
  mode: 'production',
  entry: './src/index.jsx',
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: '[name].[contenthash:8].js',
    publicPath: '/',
  },
  module: {
    rules: [
      {
        test: /\.jsx?$/,
        exclude: /node_modules/,
        use: {
          loader: 'babel-loader',
          options: {
            presets: [
              '@babel/preset-react',
            ],
          },
        },
      },
      {
        test: /\.css$/,
        use: ['style-loader', 'css-loader'],
      },
    ],
  },
  resolve: {
    extensions: ['.js', '.jsx'],
  },
  plugins: [
    new HtmlWebpackPlugin({
      template: './public/index.html',
    }),
    // ★ 只需要加这一行！
    new IeCompatWebpackPlugin({
      ie: 9,            // 目标 IE9+
      splitCSS: true,   // 拆分 CSS
      debug: false,
    }),
  ],
};
