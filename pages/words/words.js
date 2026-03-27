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

  goToWordList: function (e) {
    const type = e.currentTarget.dataset.type;
    let filterCondition = {};

    if (type === "review") {
      const threeDaysAgo = new Date();
      threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
      filterCondition = {
        _openid: this.getOpenid(),
        status: _.lt(3),
        createDate: _.gte(threeDaysAgo),
      };
    } else if (type === "mastered") {
      filterCondition = {
        _openid: this.getOpenid(),
        status: 3,
      };
    } else {
      filterCondition = {
        _openid: this.getOpenid(),
      };
    }

    wx.navigateTo({
      url: `/pages/words/list/list?filter=${encodeURIComponent(JSON.stringify(filterCondition))}&title=${type === "all" ? "全部单词" : type === "review" ? "今日需复习" : "已掌握"}`,
    });
  },

  showWordDetail: function (e) {
    const item = e.currentTarget.dataset.item;
    wx.navigateTo({
      url: `/pages/words/detail/detail?id=${item._id}`,
    });
  },
});
