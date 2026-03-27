const app = getApp();
const db = wx.cloud.database();

Page({
  data: {
    wordId: "",
    wordData: {},
    statusText: ["新学", "熟悉中", "已熟悉", "已掌握"],
  },

  onLoad: function (options) {
    if (options.id) {
      this.setData({ wordId: options.id });
      this.loadWord(options.id);
    }
  },

  getOpenid: function () {
    return app.globalData.openid || wx.getStorageSync("openid");
  },

  loadWord: function (id) {
    wx.showLoading({ title: "加载中..." });

    db.collection("words")
      .doc(id)
      .get()
      .then((res) => {
        const data = res.data;
        const date = new Date(data.createDate);
        const createDate = `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()}`;

        this.setData({
          wordData: {
            ...data,
            createDate,
          },
        });
        wx.hideLoading();
      })
      .catch((err) => {
        wx.hideLoading();
        console.error("加载单词失败", err);
        wx.showToast({ title: "加载失败", icon: "none" });
      });
  },

  editWord: function () {
    const data = this.data.wordData;
    wx.navigateTo({
      url: `/pages/words/add-word/add-word?id=${data._id}&word=${data.word}&meaning=${data.meaning}&phonetic=${data.phonetic || ''}&example=${data.example || ''}&memoryAid=${data.memoryAid || ''}`,
    });
  },

  deleteWord: function () {
    const that = this;
    wx.showModal({
      title: "确认删除",
      content: `确定要删除"${this.data.wordData.word}"吗？`,
      success: (res) => {
        if (res.confirm) {
          db.collection("words")
            .doc(this.data.wordId)
            .remove()
            .then(() => {
              wx.showToast({ title: "删除成功", icon: "success" });
              setTimeout(() => wx.navigateBack(), 1000);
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
