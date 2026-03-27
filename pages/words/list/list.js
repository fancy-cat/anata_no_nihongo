const app = getApp();
const db = wx.cloud.database();
const _ = db.command;

Page({
  data: {
    wordList: [],
    loading: false,
  },

  onLoad: function (options) {
    const title = options.title || "单词列表";
    wx.setNavigationBarTitle({ title });

    if (options.filter) {
      try {
        const filter = JSON.parse(decodeURIComponent(options.filter));
        this.loadWords(filter);
      } catch (e) {
        console.error("解析筛选条件失败", e);
        this.loadWords({ _openid: this.getOpenid() });
      }
    } else {
      this.loadWords({ _openid: this.getOpenid() });
    }
  },

  getOpenid: function () {
    return app.globalData.openid || wx.getStorageSync("openid");
  },

  loadWords: function (filter) {
    const openid = this.getOpenid();
    if (!openid) {
      wx.showToast({ title: "登录中...", icon: "none" });
      return;
    }

    this.setData({ loading: true });

    db.collection("words")
      .where(filter)
      .orderBy("createDate", "desc")
      .get()
      .then((res) => {
        const words = res.data.map((item) => {
          const date = new Date(item.createDate);
          return {
            ...item,
            formatDate: `${date.getMonth() + 1}/${date.getDate()}`,
          };
        });

        this.setData({
          wordList: words,
          loading: false,
        });
      })
      .catch((err) => {
        console.error("加载单词失败", err);
        this.setData({ loading: false });
        wx.showToast({ title: "加载失败", icon: "none" });
      });
  },

  showWordDetail: function (e) {
    const item = e.currentTarget.dataset.item;
    wx.navigateTo({
      url: `/pages/words/detail/detail?id=${item._id}`,
    });
  },
});
