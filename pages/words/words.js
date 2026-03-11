const app = getApp();
const db = wx.cloud.database();
const _ = db.command;

Page({
  data: {
    wordList: [],
    searchKey: "",
    totalWords: 0,
    dueToday: 0,
    masteredWords: 0,
    loading: false,
    statusText: ["新学", "熟悉中", "已熟悉", "已掌握"],
  },

  onLoad: function () {
    this.loadWords();
  },

  onShow: function () {
    this.loadWords();
    this.loadStats();
  },

  // 获取当前用户 openid
  getOpenid: function () {
    return app.globalData.openid || wx.getStorageSync("openid");
  },

  loadWords: function () {
    const openid = this.getOpenid();
    if (!openid) {
      wx.showToast({ title: "登录中...", icon: "none" });
      return;
    }

    this.setData({ loading: true });

    db.collection("words")
      .where({ _openid: openid, isPinned: true, status: _.lt(3) })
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

  loadStats: function () {
    const openid = this.getOpenid();
    if (!openid) return;

    db.collection("words")
      .where({ _openid: openid })
      .count()
      .then((res) => {
        this.setData({ totalWords: res.total });
      });

    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

    db.collection("words")
      .where({
        _openid: openid,
        status: _.lt(3),
        createDate: _.gte(threeDaysAgo),
      })
      .count()
      .then((res) => {
        this.setData({ dueToday: res.total });
      });

    db.collection("words")
      .where({ _openid: openid, status: 3 })
      .count()
      .then((res) => {
        this.setData({ masteredWords: res.total });
      });
  },

  onSearchInput: function (e) {
    this.setData({ searchKey: e.detail.value });
  },

  searchWords: function () {
    const openid = this.getOpenid();
    if (!openid) return;

    if (!this.data.searchKey.trim()) {
      this.loadWords();
      return;
    }

    this.setData({ loading: true });

    db.collection("words")
      .where({
        _openid: openid,
        word: db.RegExp({
          regexp: this.data.searchKey,
          options: "i",
        }),
      })
      .get()
      .then((res) => {
        this.setData({ wordList: res.data, loading: false });
      });
  },

  goToAddWord: function () {
    wx.navigateTo({ url: "/pages/words/add-word/add-word" });
  },

  goToReview: function () {
    wx.navigateTo({ url: "/pages/words/review/review" });
  },

  showSummary: function () {
    const d = this.data;
    wx.showModal({
      title: "学习汇总",
      content: `总单词数：${d.totalWords}\n今日需复习：${d.dueToday}\n已掌握：${d.masteredWords}\n学习进度：${d.totalWords > 0 ? Math.round((d.masteredWords / d.totalWords) * 100) : 0}%`,
      showCancel: false,
      confirmText: "继续加油",
    });
  },

  showWordDetail: function (e) {
    const item = e.currentTarget.dataset.item;
    const isMastered = item.status === 3;
    const itemList = [
      "编辑",
      "删除",
      isMastered ? "改为未掌握" : "标记为已掌握",
    ];
    if (item.isPinned) {
      itemList.splice(1, 0, "取消首页展示");
    } else {
      itemList.splice(1, 0, "添加到首页");
    }
    wx.showActionSheet({
      itemList: itemList,
      success: (res) => {
        if (res.tapIndex === 0) this.editWord(item);
        else if (res.tapIndex === 1) {
          if (item.isPinned) this.togglePin(item, false);
          else this.togglePin(item, true);
        } else if (res.tapIndex === 2) this.deleteWord(item);
        else if (res.tapIndex === 3) {
          if (isMastered) this.toggleMasteredStatus(item, false);
          else this.markAsMastered(item);
        }
      },
    });
  },

  editWord: function (item) {
    wx.navigateTo({
      url: `/pages/words/add-word/add-word?id=${item._id}&word=${item.word}&meaning=${item.meaning}&phonetic=${item.phonetic || ""}`,
    });
  },

  deleteWord: function (item) {
    wx.showModal({
      title: "确认删除",
      content: `确定要删除单词"${item.word}"吗？`,
      success: (res) => {
        if (res.confirm) {
          db.collection("words")
            .doc(item._id)
            .remove()
            .then(() => {
              wx.showToast({ title: "删除成功", icon: "success" });
              this.loadWords();
              this.loadStats();
            });
        }
      },
    });
  },

  markAsMastered: function (item) {
    db.collection("words")
      .doc(item._id)
      .update({
        data: { status: 3, updateDate: new Date() },
      })
      .then(() => {
        wx.showToast({ title: "已标记为掌握", icon: "success" });
        this.loadWords();
        this.loadStats();
      });
  },

  toggleMasteredStatus: function (item, toMastered) {
    const newStatus = toMastered ? 3 : 0;
    db.collection("words")
      .doc(item._id)
      .update({
        data: { status: newStatus, updateDate: new Date() },
      })
      .then(() => {
        wx.showToast({
          title: toMastered ? "已标记为掌握" : "已改为未掌握",
          icon: "success",
        });
        this.loadWords();
        this.loadStats();
      });
  },

  togglePin: function (item, pin) {
    db.collection("words")
      .doc(item._id)
      .update({
        data: { isPinned: pin, updateDate: new Date() },
      })
      .then(() => {
        wx.showToast({
          title: pin ? "已添加到首页" : "已取消首页展示",
          icon: "success",
        });
        this.loadWords();
        this.loadStats();
      });
  },
});
