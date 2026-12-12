const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
module.exports = {
  entry: path.resolve(__dirname, 'src/index.tsx'),
  output: { path: path.resolve(__dirname, 'dist'), filename: 'assets/[name].[contenthash].js', clean: true, publicPath: '/' },
  resolve: { extensions: ['.tsx','.ts','.js'] },
  module: { rules: [
    { test: /\.tsx?$/, exclude: /node_modules/, use: { loader: 'ts-loader', options: { configFile: path.resolve(__dirname, 'tsconfig.json') } } },
    { test: /\.css$/, use: ['style-loader','css-loader','postcss-loader'] }
  ]},
  plugins: [new HtmlWebpackPlugin({ template: path.resolve(__dirname,'public.html'), title:'Afterglow | Discover events' })],
  devServer: { port: 3001, historyApiFallback: true, proxy: [{ context: ['/api'], target: 'http://localhost:10000' }] }
};
