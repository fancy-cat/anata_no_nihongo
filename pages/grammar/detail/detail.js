const app = getApp();
const db = wx.cloud.database();

Page({
  data: {
    grammarId: "",
    title: "",
    groupName: "",
    summary: "",
    content: "",
    examples: [],
    starRating: 0,
    createDate: "",
  },

  onLoad: function (options) {
    if (options.id) {
      this.setData({ grammarId: options.id });
      this.loadGrammar(options.id);
    }
  },

  loadGrammar: function (id) {
    wx.showLoading({ title: "加载中..." });

    const openid = this.getOpenid();

    db.collection("grammar")
      .doc(id)
      .get()
      .then((res) => {
        const data = res.data;
        const date = new Date(data.createDate);
        const createDate = `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()}`;

        this.setData({
          title: data.title,
          groupName: data.groupName || "未分组",
          summary: data.summary,
          content: data.content,
          examples: data.examples || [],
          starRating: data.starRating || 0,
          createDate,
        });
        wx.hideLoading();
      })
      .catch((err) => {
        wx.hideLoading();
        console.error("加载语法失败", err);
        wx.showToast({ title: "加载失败", icon: "none" });
      });
  },

  getOpenid: function () {
    return app.globalData.openid || wx.getStorageSync("openid");
  },

  goBack: function () {
    wx.navigateBack();
  },

  editGrammar: function () {
    wx.navigateTo({
      url: `/pages/grammar/add-grammar/add-grammar?id=${this.data.grammarId}`,
    });
  },

  addExample: function () {
    wx.navigateTo({
      url: `/pages/grammar/add-grammar/add-grammar?id=${this.data.grammarId}&addExample=true`,
    });
  },

  deleteGrammar: function () {
    const that = this;
    const openid = this.getOpenid();
    if (!openid) {
      wx.showToast({ title: "请先登录", icon: "none" });
      return;
    }

    wx.showModal({
      title: "确认删除",
      content: `确定要删除"${this.data.title}"吗？`,
      success: (res) => {
        if (res.confirm) {
          db.collection("grammar")
            .doc(this.data.grammarId)
            .remove()
            .then(() => {
              wx.showToast({ title: "删除成功", icon: "success" });
              wx.navigateBack();
            })
            .catch((err) => {
              wx.showToast({ title: "删除失败", icon: "none" });
              console.error(err);
            });
        }
      },
    });
  },
});
