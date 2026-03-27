const app = getApp();
const db = wx.cloud.database();

Page({
  data: {
    grammarId: "",
    title: "",
    groupIndex: 0,
    groups: [],
    summary: "",
    content: "",
    examples: [],
    exampleInput: "",
    exampleTranslation: "",
    isEdit: false,
    showAddGroupModal: false,
    newGroupNameA: "",
    newGroupNameC: "",
    starRating: 0,
    addExampleMode: false,
  },

  db: null,

  onLoad: function (options) {
    this.db = wx.cloud.database();

    // 检查是否是添加例句模式
    if (options.addExample === "true") {
      this.setData({ addExampleMode: true });
      if (options.id) {
        this.setData({ grammarId: options.id });
        this.loadGrammarForAddExample(options.id);
      }
      return;
    }

    if (options.id) {
      this.setData({
        grammarId: options.id,
        isEdit: true,
      });
      this.loadGrammar(options.id);
      wx.setNavigationBarTitle({ title: "编辑语法" });
    } else {
      this.loadGroups();
    }
  },

  loadGrammarForAddExample: function (id) {
    wx.showLoading({ title: "加载中..." });

    db.collection("grammar")
      .doc(id)
      .get()
      .then((res) => {
        const data = res.data;
        this.setData({
          title: data.title,
          examples: data.examples || [],
        });
        wx.hideLoading();
      })
      .catch((err) => {
        wx.hideLoading();
        console.error("加载语法失败", err);
      });
  },

  loadGroups: function () {
    const that = this;
    const openid = this.getOpenid();

    db.collection("grammar_groups")
      .where({ _openid: openid })
      .orderBy("createDate", "asc")
      .get()
      .then((res) => {
        const groups = res.data.map((item) => ({
          value: item._id,
          label: item.name || (item.nameA + (item.nameC ? ":" + item.nameC : "")),
        }));
        groups.unshift({ value: "", label: "+ 新建分组" });
        that.setData({ groups });
      });
  },

  loadGrammar: function (id) {
    wx.showLoading({ title: "加载中..." });

    const openid = this.getOpenid();

    // 先加载分组列表
    db.collection("grammar_groups")
      .where({ _openid: openid })
      .orderBy("createDate", "asc")
      .get()
      .then((res) => {
        const groups = res.data.map((item) => ({
          value: item._id,
          label: item.name,
        }));
        groups.unshift({ value: "", label: "+ 新建分组" });

        // 再加载语法详情
        return this.db.collection("grammar").doc(id).get().then((grammarRes) => {
          const data = grammarRes.data;
          const groupIndex = data.groupId
            ? groups.findIndex((g) => g.value === data.groupId)
            : 0;

          this.setData({
            groups,
            title: data.title,
            groupIndex: groupIndex >= 0 ? groupIndex : 0,
            summary: data.summary,
            content: data.content,
            examples: data.examples || [],
            starRating: data.starRating || 0,
          });
          wx.hideLoading();
        });
      })
      .catch((err) => {
        wx.hideLoading();
        console.error("加载语法失败", err);
      });
  },

  getOpenid: function () {
    return app.globalData.openid || wx.getStorageSync("openid");
  },

  onTitleInput: function (e) {
    this.setData({ title: e.detail.value });
  },

  onGroupChange: function (e) {
    const index = e.detail.value;
    if (this.data.groups[index] && this.data.groups[index].value === "") {
      // 选择新建分组
      this.setData({
        showAddGroupModal: true,
        newGroupNameA: "",
        newGroupNameC: "",
      });
    } else {
      this.setData({ groupIndex: index });
    }
  },

  onStarSelect: function (e) {
    const rating = parseInt(e.currentTarget.dataset.star);
    this.setData({ starRating: rating });
  },

  closeAddGroupModal: function () {
    this.setData({
      showAddGroupModal: false,
      newGroupNameA: "",
      newGroupNameC: "",
    });
  },

  onNameAInput: function (e) {
    this.setData({ newGroupNameA: e.detail.value });
  },

  onNameCInput: function (e) {
    this.setData({ newGroupNameC: e.detail.value });
  },

  confirmAddGroup: function () {
    const { newGroupNameA, newGroupNameC } = this.data;
    if (!newGroupNameA.trim()) {
      wx.showToast({ title: "请输入标题 1", icon: "none" });
      return;
    }

    this.createGroup(newGroupNameA.trim(), newGroupNameC.trim());
  },

  createGroup: function (nameA, nameC) {
    const openid = this.getOpenid();
    if (!openid) {
      wx.showToast({ title: "请先登录", icon: "none" });
      return;
    }

    const that = this;
    wx.showLoading({ title: "创建中..." });

    console.log("创建分组，nameA:", nameA, "nameC:", nameC);

    db.collection("grammar_groups")
      .add({
        data: {
          name: nameA + (nameC ? ":" + nameC : ""),
          nameA: nameA,
          nameC: nameC,
          createDate: new Date(),
        },
      })
      .then((res) => {
        console.log("分组创建成功", res);
        wx.hideLoading();
        // 重新加载分组列表
        return that.loadGroups();
      })
      .then(() => {
        // 找到新创建的分组并设置为选中
        const newIndex = that.data.groups.findIndex(g => g.label.includes(nameA));
        that.setData({
          groupIndex: newIndex >= 0 ? newIndex : 0,
          showAddGroupModal: false,
          newGroupNameA: "",
          newGroupNameC: "",
        });
        wx.showToast({ title: "分组创建成功", icon: "success" });
      })
      .catch((err) => {
        console.error("分组创建失败", err);
        wx.hideLoading();
        wx.showToast({
          title: err.errMsg || "创建失败",
          icon: "none",
          duration: 2000
        });
      });
  },

  onSummaryInput: function (e) {
    this.setData({ summary: e.detail.value });
  },

  onContentInput: function (e) {
    this.setData({ content: e.detail.value });
  },

  onExampleInput: function (e) {
    this.setData({ exampleInput: e.detail.value });
  },

  onExampleTranslationInput: function (e) {
    this.setData({ exampleTranslation: e.detail.value });
  },

  addExample: function () {
    const { exampleInput, exampleTranslation, examples } = this.data;

    if (!exampleInput.trim() || !exampleTranslation.trim()) {
      wx.showToast({ title: "请填写日语和中文翻译", icon: "none" });
      return;
    }

    this.setData({
      examples: [
        ...examples,
        {
          ja: exampleInput.trim(),
          zh: exampleTranslation.trim(),
        },
      ],
      exampleInput: "",
      exampleTranslation: "",
    });
  },

  removeExample: function (e) {
    const index = e.currentTarget.dataset.index;
    const examples = this.data.examples;
    examples.splice(index, 1);
    this.setData({ examples });
  },

  goBack: function () {
    wx.navigateBack();
  },

  submitGrammar: function () {
    const openid = this.getOpenid();
    if (!openid) {
      wx.showToast({ title: "请先登录", icon: "none" });
      return;
    }

    // 添加例句模式
    if (this.data.addExampleMode) {
      const { grammarId, exampleInput, exampleTranslation, examples } = this.data;

      if (!exampleInput.trim() || !exampleTranslation.trim()) {
        wx.showToast({ title: "请填写日语和中文翻译", icon: "none" });
        return;
      }

      const newExamples = [
        ...examples,
        {
          ja: exampleInput.trim(),
          zh: exampleTranslation.trim(),
        },
      ];

      wx.showLoading({ title: "保存中..." });

      this.db
        .collection("grammar")
        .doc(grammarId)
        .update({ data: { examples: newExamples, updateDate: new Date() } })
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

      return;
    }

    const {
      grammarId,
      title,
      groupIndex,
      groups,
      summary,
      content,
      examples,
      isEdit,
      starRating,
    } = this.data;

    if (!title.trim()) {
      wx.showToast({ title: "请输入标题", icon: "none" });
      return;
    }

    if (!summary.trim()) {
      wx.showToast({ title: "请输入摘要", icon: "none" });
      return;
    }

    if (!content.trim()) {
      wx.showToast({ title: "请输入详细内容", icon: "none" });
      return;
    }

    if (!examples || examples.length === 0) {
      wx.showToast({ title: "请至少添加一个例句", icon: "none" });
      return;
    }

    const groupId = (groups[groupIndex] && groups[groupIndex].value) || null;
    const groupName = (groups[groupIndex] && groups[groupIndex].label) || null;
    const groupLabel = (groups[groupIndex] && groups[groupIndex].label) || "";
    // 解析分组的 nameA 和 nameC
    let groupNameA = "";
    let groupNameC = "";
    if (groupLabel.includes(":")) {
      const parts = groupLabel.split(":");
      groupNameA = parts[0];
      groupNameC = parts[1] || "";
    } else {
      groupNameA = groupLabel;
    }

    const data = {
      title: title.trim(),
      summary: summary.trim(),
      content: content.trim(),
      examples: examples,
      groupId: groupId,
      groupName: groupName,
      groupNameA: groupNameA,
      groupNameC: groupNameC,
      starRating: starRating,
      updateDate: new Date(),
    };

    wx.showLoading({ title: "保存中..." });

    if (isEdit && grammarId) {
      this.db
        .collection("grammar")
        .doc(grammarId)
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
      this.db
        .collection("grammar")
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
