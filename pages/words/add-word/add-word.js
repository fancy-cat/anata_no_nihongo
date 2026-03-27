const app = getApp();
const db = wx.cloud.database();

Page({
  data: {
    wordId: "",
    word: "",
    phonetic: "",
    meaning: "",
    example: "",
    memoryAid: "",
    isEdit: false,
  },

  onLoad: function (options) {
    if (options.id) {
      this.setData({
        wordId: options.id,
        word: decodeURIComponent(options.word || ""),
        phonetic: decodeURIComponent(options.phonetic || ""),
        meaning: decodeURIComponent(options.meaning || ""),
        example: decodeURIComponent(options.example || ""),
        memoryAid: decodeURIComponent(options.memoryAid || ""),
        isEdit: true,
      });
      wx.setNavigationBarTitle({ title: "编辑单词" });
    }
  },

  onWordInput: function (e) {
    this.setData({ word: e.detail.value });
  },

  onPhoneticInput: function (e) {
    this.setData({ phonetic: e.detail.value });
  },

  onMeaningInput: function (e) {
    this.setData({ meaning: e.detail.value });
  },

  onExampleInput: function (e) {
    this.setData({ example: e.detail.value });
  },

  onMemoryAidInput: function (e) {
    this.setData({ memoryAid: e.detail.value });
  },

  goBack: function () {
    wx.navigateBack();
  },

  submitWord: function () {
    const openid = app.globalData.openid || wx.getStorageSync("openid");
    if (!openid) {
      wx.showToast({ title: "请先登录", icon: "none" });
      return;
    }

    const { wordId, word, meaning, phonetic, example, memoryAid, isEdit } = this.data;

    if (!word.trim()) {
      wx.showToast({ title: "请输入单词", icon: "none" });
      return;
    }

    if (!meaning.trim()) {
      wx.showToast({ title: "请输入释义", icon: "none" });
      return;
    }

    const data = {
      word: word.trim(),
      phonetic: phonetic.trim(),
      meaning: meaning.trim(),
      example: example.trim(),
      memoryAid: memoryAid.trim(),
      status: 0,
      reviewCount: 0,
      updateDate: new Date(),
    };

    wx.showLoading({ title: "保存中..." });

    if (isEdit && wordId) {
      db.collection("words")
        .doc(wordId)
        .update({ data })
        .then(() => {
          wx.hideLoading();
          wx.showToast({ title: "保存成功", icon: "success" });
          setTimeout(() => wx.navigateBack(), 1000);
        })
        .catch((err) => {
          wx.hideLoading();
          wx.showToast({ title: "保存失败", icon: "none" });
          console.error(err);
        });
    } else {
      data.createDate = new Date();
      db.collection("words")
        .add({ data })
        .then(() => {
          wx.hideLoading();
          wx.showToast({ title: "添加成功", icon: "success" });
          setTimeout(() => wx.navigateBack(), 1000);
        })
        .catch((err) => {
          wx.hideLoading();
          wx.showToast({ title: "添加失败", icon: "none" });
          console.error(err);
        });
    }
  },
});
