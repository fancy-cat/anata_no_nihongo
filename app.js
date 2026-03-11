App({
  globalData: {
    userInfo: null,
    openid: null,
  },

  onLaunch: function () {
    // 初始化云开发
    if (wx.cloud) {
      wx.cloud.init({
        env: "cloud1-7g5nwmic5368aac3",
        traceUser: true,
      });
    }

    // 获取用户 openid
    this.getOpenid();
  },

  // 获取用户 openid
  getOpenid: function () {
    const that = this;
    // 先检查本地缓存
    const cachedOpenid = wx.getStorageSync("openid");
    if (cachedOpenid) {
      that.globalData.openid = cachedOpenid;
      console.log("使用缓存的 openid:", cachedOpenid);
      return;
    }

    // 调用云函数获取 openid
    wx.cloud.callFunction({
      name: "login",
      data: {},
      success: (res) => {
        console.log("获取 openid 成功:", res.result.openid);
        that.globalData.openid = res.result.openid;
        wx.setStorageSync("openid", res.result.openid);
      },
      fail: (err) => {
        console.error("获取 openid 失败:", err);
      },
    });
  },

  // 获取当前用户的 openid
  getCurrentOpenid: function () {
    return this.globalData.openid;
  },
});
