/**
 * @name 代理的配置
 * @see 浏览器统一请求 /api/**，代理转发到后端时移除 /api 前缀。
 *      生产环境不会加载本文件，部署层反向代理也必须应用相同的路径转换。
 * -------------------------------
 * The agent cannot take effect in the production environment
 * so there is no configuration of the production environment
 * For details, please see
 * https://pro.ant.design/docs/deploy
 *
 * @doc https://umijs.org/docs/guides/proxy
 */
export default {
  dev: {
    '/api': {
      target: 'http://localhost:8080',
      changeOrigin: true,
      pathRewrite: { '^/api': '' },
    },
  },
  /**
   * @name 详细的代理配置
   * @doc https://github.com/chimurai/http-proxy-middleware
   */
  test: {
    // 测试环境同样对接当前无 /api 前缀的后端。
    '/api': {
      target: 'http://localhost:8080',
      changeOrigin: true,
      pathRewrite: { '^/api': '' },
    },
  },
  pre: {
    '/api': {
      target: 'your pre url',
      changeOrigin: true,
      pathRewrite: { '^/api': '' },
    },
  },
};
