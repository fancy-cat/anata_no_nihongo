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

  goBack: function () {
    wx.navigateBack();
  },
});
