const app = getApp();
const db = wx.cloud.database();

Page({
  data: {
    wordList: [],
    currentWord: null,
    currentIndex: 0,
    total: 0,
    progressPercent: 0,
    showMeaning: false,
    isComplete: false,
  },

  onLoad: function () {
    this.loadReviewWords();
  },

  getOpenid: function () {
    return app.globalData.openid || wx.getStorageSync("openid");
  },

  loadReviewWords: function () {
    const openid = this.getOpenid();
    if (!openid) {
      wx.showToast({ title: "登录中...", icon: "none" });
      return;
    }

    wx.showLoading({ title: "加载中..." });

    // 计算两天前的日期
    const twoDaysAgo = new Date();
    twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
    twoDaysAgo.setHours(0, 0, 0, 0);

    // 先查询两天前的所有未掌握单词，按时间倒序取 40 个
    db.collection("words")
      .where({ _openid: openid, status: db.command.lt(3), createDate: db.command.lte(twoDaysAgo) })
      .orderBy("createDate", "desc")
      .limit(40)
      .get()
      .then((res) => {
        // 如果没有两天前的单词，则查询所有未掌握单词（倒序 40 个）
        if (res.data.length === 0) {
          return db.collection("words")
            .where({ _openid: openid, status: db.command.lt(3) })
            .orderBy("createDate", "desc")
            .limit(40)
            .get();
        }
        return res;
      })
      .then((res) => {
        wx.hideLoading();
        if (res.data.length === 0) {
          this.setData({ wordList: [] });
          return;
        }
        this.setData({
          wordList: res.data,
          total: res.data.length,
          currentWord: res.data[0],
          currentIndex: 0,
        });
      })
      .catch((err) => {
        wx.hideLoading();
        wx.showToast({ title: "加载失败", icon: "none" });
        console.error(err);
      });
  },

  toggleMeaning: function () {
    this.setData({ showMeaning: !this.data.showMeaning });
  },

  rateWord: function (e) {
    const rate = e.currentTarget.dataset.rate;
    const word = this.data.currentWord;

    let newStatus = word.status;
    let newReviewCount = (word.reviewCount || 0) + 1;

    if (rate === 0) newStatus = 0;
    else if (rate === 1) newStatus = Math.max(newStatus, 1);
    else if (rate === 2) newStatus = Math.min(newStatus + 1, 3);

    db.collection("words")
      .doc(word._id)
      .update({
        data: {
          status: newStatus,
          reviewCount: newReviewCount,
          updateDate: new Date(),
        },
      })
      .then(() => {
        this.nextWord();
      });
  },

  nextWord: function () {
    const nextIndex = this.data.currentIndex + 1;

    if (nextIndex >= this.data.wordList.length) {
      this.setData({ isComplete: true, progressPercent: 100 });
      return;
    }

    this.setData({
      currentWord: this.data.wordList[nextIndex],
      currentIndex: nextIndex,
      showMeaning: false,
      progressPercent: Math.round(
        (nextIndex / this.data.wordList.length) * 100,
      ),
    });
  },

  onWordLongPress: function () {
    const word = this.data.currentWord;
    wx.showActionSheet({
      itemList: word.isPinned ? ["取消首页展示"] : ["添加到首页"],
      success: (res) => {
        if (res.tapIndex === 0) {
          this.togglePin(word, !word.isPinned);
        }
      },
    });
  },

  togglePin: function (word, pin) {
    db.collection("words")
      .doc(word._id)
      .update({
        data: { isPinned: pin, updateDate: new Date() },
      })
      .then(() => {
        wx.showToast({ title: pin ? "已添加到首页" : "已取消首页展示", icon: "success" });
        // 更新当前单词的 isPinned 状态
        this.setData({
          currentWord: { ...this.data.currentWord, isPinned: pin },
        });
      });
  },

  goBack: function () {
    wx.navigateBack();
  },
});
