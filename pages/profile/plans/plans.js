const app = getApp();
const db = wx.cloud.database();

Page({
  data: {
    planTitle: "",
    planContent: "",
    dueDate: "",
    plans: [],
    doingPlans: [],
    donePlans: [],
  },

  getOpenid: function () {
    return app.globalData.openid || wx.getStorageSync("openid");
  },

  onLoad: function () {
    this.loadPlans();
  },

  onShow: function () {
    this.loadPlans();
  },

  onTitleInput: function (e) {
    this.setData({ planTitle: e.detail.value });
  },

  onContentInput: function (e) {
    this.setData({ planContent: e.detail.value });
  },

  onDateChange: function (e) {
    this.setData({ dueDate: e.detail.value });
  },

  loadPlans: function () {
    const openid = this.getOpenid();
    if (!openid) {
      wx.showToast({ title: "登录中...", icon: "none" });
      return;
    }

    db.collection("plans")
      .where({ _openid: openid })
      .orderBy("dueDate", "asc")
      .get()
      .then((res) => {
        const plans = res.data.map((item) => {
          const date = new Date(item.dueDate);
          const updateDate = item.updateDate ? new Date(item.updateDate) : null;
          return {
            ...item,
            dueDate: `${date.getMonth() + 1}/${date.getDate()}`,
            updateDate: updateDate
              ? `${updateDate.getMonth() + 1}/${updateDate.getDate()}`
              : "",
          };
        });
        this.setData({
          plans,
          doingPlans: plans.filter((p) => !p.done),
          donePlans: plans.filter((p) => p.done),
        });
      });
  },

  addPlan: function () {
    const openid = this.getOpenid();
    if (!openid) {
      wx.showToast({ title: "请先登录", icon: "none" });
      return;
    }

    const { planTitle, planContent, dueDate } = this.data;

    if (!planTitle.trim()) {
      wx.showToast({ title: "请输入计划标题", icon: "none" });
      return;
    }
    if (!dueDate) {
      wx.showToast({ title: "请选择截止日期", icon: "none" });
      return;
    }

    wx.showLoading({ title: "添加中..." });

    db.collection("plans")
      .add({
        data: {
          _openid: openid,
          title: planTitle.trim(),
          content: planContent.trim(),
          dueDate: new Date(dueDate),
          done: false,
          createDate: new Date(),
          updateDate: new Date(),
        },
      })
      .then(() => {
        wx.hideLoading();
        wx.showToast({ title: "添加成功", icon: "success" });
        this.setData({ planTitle: "", planContent: "", dueDate: "" });
        this.loadPlans();
      })
      .catch((err) => {
        wx.hideLoading();
        wx.showToast({ title: "添加失败", icon: "none" });
        console.error(err);
      });
  },

  togglePlan: function (e) {
    const id = e.currentTarget.dataset.id;
    const plan = this.data.plans.find((p) => p._id === id);
    db.collection("plans")
      .doc(id)
      .update({
        data: { done: !plan.done, updateDate: new Date() },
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
});
