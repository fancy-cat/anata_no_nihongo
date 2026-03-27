const app = getApp();
const db = wx.cloud.database();

Page({
  data: {
    avatarUrl: "/images/default-avatar.png",
    nickname: "",
    currentDate: "",
    wordCount: 0,
    grammarCount: 0,
    studyDays: 0,
    plans: [],
  },

  getOpenid: function () {
    return app.globalData.openid || wx.getStorageSync("openid");
  },

  onLoad: function () {
    this.setCurrentDate();
    this.loadUserInfo();
    this.loadPlans();
    this.loadStats();
  },

  onShow: function () {
    this.loadUserInfo();
    this.loadPlans();
    this.loadStats();
  },

  setCurrentDate: function () {
    const now = new Date();
    const dateStr = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日`;
    const weekDays = [
      "日曜日",
      "月曜日",
      "火曜日",
      "水曜日",
      "木曜日",
      "金曜日",
      "土曜日",
    ];
    this.setData({ currentDate: `${dateStr} ${weekDays[now.getDay()]}` });
  },

  loadUserInfo: function () {
    const userInfo = wx.getStorageSync("userInfo");
    if (userInfo) {
      this.setData({
        avatarUrl: userInfo.avatarUrl || "/images/default-avatar.png",
        nickname: userInfo.nickname || "",
      });
    }
  },

  loadStats: function () {
    const openid = this.getOpenid();
    if (!openid) return;

    db.collection("words")
      .where({ _openid: openid })
      .count()
      .then((res) => {
        this.setData({ wordCount: res.total });
      });
    db.collection("grammar")
      .where({ _openid: openid })
      .count()
      .then((res) => {
        this.setData({ grammarCount: res.total });
      });
    db.collection("words")
      .where({ _openid: openid })
      .field({ createDate: true })
      .get()
      .then((res) => {
        const dates = new Set();
        res.data.forEach((item) => {
          const date = new Date(item.createDate);
          dates.add(
            `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`,
          );
        });
        this.setData({ studyDays: dates.size });
      });
  },

  loadPlans: function () {
    const openid = this.getOpenid();
    if (!openid) return;

    db.collection("plans")
      .where({ _openid: openid })
      .orderBy("dueDate", "asc")
      .get()
      .then((res) => {
        this.setData({
          plans: res.data.map((item) => ({
            ...item,
            dueDate: new Date(item.dueDate).toLocaleDateString("zh-CN", {
              month: "numeric",
              day: "numeric",
            }),
          })),
        });
      });
  },

  chooseAvatar: function () {
    const that = this;
    wx.chooseImage({
      count: 1,
      sizeType: ["compressed"],
      sourceType: ["album", "camera"],
      success: (res) => {
        const tempFilePath = res.tempFilePaths[0];
        wx.showLoading({ title: "上传中..." });
        const cloudPath = `avatar/${Date.now()}-${Math.random().toString(36).substr(2, 9)}.png`;
        wx.cloud
          .uploadFile({ cloudPath, filePath: tempFilePath })
          .then((uploadRes) => {
            const userInfo = wx.getStorageSync("userInfo") || {};
            userInfo.avatarUrl = uploadRes.fileID;
            wx.setStorageSync("userInfo", userInfo);
            that.setData({ avatarUrl: uploadRes.fileID });
            wx.hideLoading();
            wx.showToast({ title: "头像已更新", icon: "success" });
          })
          .catch((err) => {
            wx.hideLoading();
            console.error(err);
            const userInfo = wx.getStorageSync("userInfo") || {};
            userInfo.avatarUrl = tempFilePath;
            wx.setStorageSync("userInfo", userInfo);
            that.setData({ avatarUrl: tempFilePath });
            wx.showToast({ title: "头像已更新", icon: "success" });
          });
      },
    });
  },

  editProfile: function () {
    wx.navigateTo({ url: "/pages/profile/edit-profile/edit-profile" });
  },

  goToPlans: function () {
    wx.navigateTo({ url: "/pages/profile/plans/plans" });
  },

  goToChallenge: function () {
    wx.navigateTo({ url: "/pages/challenge/challenge" });
  },

  togglePlan: function (e) {
    const id = e.currentTarget.dataset.id;
    db.collection("plans")
      .doc(id)
      .update({
        data: {
          done: !this.data.plans.find((p) => p._id === id).done,
          updateDate: new Date(),
        },
      })
      .then(() => {
        this.loadPlans();
        wx.showToast({ title: "已更新", icon: "success" });
      });
  },

  deletePlan: function (e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: "确认删除",
      content: "确定要删除这个计划吗？",
      success: (res) => {
        if (res.confirm) {
          db.collection("plans")
            .doc(id)
            .remove()
            .then(() => {
              this.loadPlans();
              wx.showToast({ title: "已删除", icon: "success" });
            });
        }
      },
    });
  },

  exportData: function () {
    const openid = this.getOpenid();
    if (!openid) {
      wx.showToast({ title: "请先登录", icon: "none" });
      return;
    }

    wx.showModal({
      title: "导出数据",
      content: "确定要导出所有学习数据吗？",
      success: (res) => {
        if (res.confirm) {
          Promise.all([
            db.collection("words").where({ _openid: openid }).get(),
            db.collection("grammar").where({ _openid: openid }).get(),
            db.collection("plans").where({ _openid: openid }).get(),
          ]).then((results) => {
            const exportData = {
              exportTime: new Date().toISOString(),
              openid: openid,
              words: results[0].data,
              grammar: results[1].data,
              plans: results[2].data,
            };
            const jsonStr = JSON.stringify(exportData, null, 2);
            const filePath = `${wx.env.USER_DATA_PATH}/export_${Date.now()}.json`;
            wx.getFileSystemManager().writeFile({
              filePath,
              data: jsonStr,
              encoding: "utf-8",
              success: () => {
                wx.showToast({
                  title: "导出成功",
                  icon: "success",
                  duration: 2000,
                });
                setTimeout(() => {
                  wx.showModal({
                    title: "提示",
                    content: `数据已导出到：${filePath}`,
                    showCancel: false,
                  });
                }, 1500);
              },
            });
          });
        }
      },
    });
  },

  clearCache: function () {
    wx.showModal({
      title: "清除缓存",
      content: "确定要清除本地缓存吗？（不影响云数据库）",
      success: (res) => {
        if (res.confirm) {
          wx.clearStorageSync();
          wx.showToast({ title: "已清除", icon: "success" });
          this.loadUserInfo();
        }
      },
    });
  },

  aboutApp: function () {
    wx.showModal({
      title: "关于学习助手",
      content:
        "版本：1.0.0\n\n帮助你记录和学习日语单词、语法的小工具。\n\n祝你学习进步！N2必胜",
      showCancel: false,
    });
  },
});
