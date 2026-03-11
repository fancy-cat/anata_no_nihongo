const app = getApp();
const db = wx.cloud.database();

Page({
  data: {
    grammarList: [],
    groupedGrammar: [],
    searchKey: "",
    loading: false,
    expandedGroups: {},
    showAddGroupModal: false,
    newGroupNameA: "",
    newGroupNameC: "",
  },

  getOpenid: function () {
    return app.globalData.openid || wx.getStorageSync("openid");
  },

  onLoad: function () {
    // 页面加载完成
  },

  onShow: function () {
    this.loadGrammar();
  },

  loadGrammar: function () {
    this.setData({ loading: true });

    const openid = this.getOpenid();

    // 同时加载语法列表和分组列表
    Promise.all([
      db.collection("grammar")
        .where({ _openid: openid })
        .orderBy("createDate", "desc")
        .get(),
      db.collection("grammar_groups")
        .where({ _openid: openid })
        .get()
    ])
      .then(([grammarRes, groupsRes]) => {
        const list = grammarRes.data.map((item) => {
          const date = new Date(item.createDate);
          return {
            ...item,
            createDate: `${date.getMonth() + 1}/${date.getDate()}`,
          };
        });

        // 构建分组映射 { groupId: { name, nameA, nameC } }
        const groupMap = {};
        groupsRes.data.forEach((g) => {
          groupMap[g._id] = {
            name: g.name,
            nameA: g.nameA || g.name,
            nameC: g.nameC || "",
          };
        });

        // 初始化所有分组（包括空分组）
        const groups = {};
        groupsRes.data.forEach((g) => {
          groups[g.name] = {
            name: g.name,
            nameA: g.nameA || g.name,
            nameC: g.nameC || "",
            items: [],
          };
        });

        // 将语法项分配到对应分组
        list.forEach((item) => {
          const groupId = item.groupId;
          const groupName = item.groupName || "未分组";

          if (!groups[groupName]) {
            // 从 groupMap 中获取 nameA 和 nameC
            const groupInfo = groupId ? groupMap[groupId] : null;
            groups[groupName] = {
              name: groupName,
              nameA: groupInfo ? groupInfo.nameA : groupName,
              nameC: groupInfo ? groupInfo.nameC : "",
              items: [],
            };
          }
          groups[groupName].items.push(item);
        });

        const groupedGrammar = Object.values(groups);

        this.setData({
          grammarList: list,
          groupedGrammar,
          loading: false
        });
      })
      .catch((err) => {
        console.error("加载语法失败", err);
        this.setData({ loading: false });
      });
  },

  toggleGroup: function (e) {
    const groupName = e.currentTarget.dataset.group;
    const expanded = this.data.expandedGroups[groupName] || false;
    this.setData({
      expandedGroups: {
        ...this.data.expandedGroups,
        [groupName]: !expanded,
      },
    });
  },

  showAddGroup: function () {
    this.setData({
      showAddGroupModal: true,
      newGroupNameA: "",
      newGroupNameC: "",
    });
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

    wx.showLoading({ title: "创建中..." });

    console.log("创建分组，nameA:", nameA, "nameC:", nameC);

    db.collection("grammar_groups")
      .add({
        data: {
          _openid: openid,
          name: nameA + (nameC ? ":" + nameC : ""),
          nameA: nameA,
          nameC: nameC,
          createDate: new Date(),
        },
      })
      .then((res) => {
        console.log("分组创建成功", res);
        wx.hideLoading();
        wx.showToast({ title: "创建成功", icon: "success" });
        this.setData({
          showAddGroupModal: false,
          newGroupNameA: "",
          newGroupNameC: "",
        });
        this.loadGrammar();
      })
      .catch((err) => {
        console.error("分组创建失败", err);
        wx.hideLoading();

        // 如果集合不存在，先尝试创建一个空记录来初始化集合
        if (err.errMsg && err.errMsg.includes("collection not exists")) {
          console.log("集合不存在，尝试初始化");
          // 这里无法直接创建集合，需要用户手动在云控制台创建
          wx.showModal({
            title: "提示",
            content: "请先在微信云开发控制台创建 grammar_groups 集合，设置权限为「所有用户可读写」",
            showCancel: false
          });
        } else {
          wx.showToast({
            title: err.errMsg || "创建失败",
            icon: "none",
            duration: 2000
          });
        }
      });
  },

  addNewGroup: function () {
    this.showAddGroup();
  },

  deleteGroup: function () {
    const that = this;
    const openid = this.getOpenid();
    if (!openid) {
      wx.showToast({ title: "请先登录", icon: "none" });
      return;
    }

    db.collection("grammar_groups")
      .where({ _openid: openid })
      .get()
      .then((res) => {
        if (res.data.length === 0) {
          wx.showToast({ title: "暂无分组", icon: "none" });
          return;
        }
        const groupNames = res.data.map((g) => g.name);
        wx.showActionSheet({
          itemList: groupNames,
          success: (actionRes) => {
            const selectedGroup = res.data[actionRes.tapIndex];
            // 检查该分组下是否有语法
            db.collection("grammar")
              .where({ _openid: openid, groupId: selectedGroup._id })
              .count()
              .then((countRes) => {
                if (countRes.total > 0) {
                  wx.showToast({ title: "该分组下有语法，无法删除", icon: "none" });
                  return;
                }
                wx.showModal({
                  title: "确认删除",
                  content: `确定要删除分组"${selectedGroup.name}"吗？`,
                  success: (confirmRes) => {
                    if (confirmRes.confirm) {
                      db.collection("grammar_groups")
                        .doc(selectedGroup._id)
                        .remove()
                        .then(() => {
                          wx.showToast({ title: "删除成功", icon: "success" });
                          that.loadGrammar();
                        });
                    }
                  },
                });
              });
          },
        });
      });
  },

  onSearchInput: function (e) {
    this.setData({ searchKey: e.detail.value });
  },

  searchGrammar: function () {
    if (!this.data.searchKey.trim()) {
      this.loadGrammar();
      return;
    }
    this.setData({ loading: true });

    const openid = this.getOpenid();

    // 同时加载语法列表和分组列表
    Promise.all([
      db.collection("grammar")
        .where({
          _openid: openid,
          title: db.RegExp({ regexp: this.data.searchKey, options: "i" }),
        })
        .get(),
      db.collection("grammar_groups")
        .where({ _openid: openid })
        .get()
    ])
      .then(([grammarRes, groupsRes]) => {
        const list = grammarRes.data.map((item) => {
          const date = new Date(item.createDate);
          return {
            ...item,
            createDate: `${date.getMonth() + 1}/${date.getDate()}`,
          };
        });

        // 构建分组映射 { groupId: { name, nameA, nameC } }
        const groupMap = {};
        groupsRes.data.forEach((g) => {
          groupMap[g._id] = {
            name: g.name,
            nameA: g.nameA || g.name,
            nameC: g.nameC || "",
          };
        });

        // 初始化所有分组（包括空分组）
        const groups = {};
        groupsRes.data.forEach((g) => {
          groups[g.name] = {
            name: g.name,
            nameA: g.nameA || g.name,
            nameC: g.nameC || "",
            items: [],
          };
        });

        // 将语法项分配到对应分组
        list.forEach((item) => {
          const groupId = item.groupId;
          const groupName = item.groupName || "未分组";

          if (!groups[groupName]) {
            // 从 groupMap 中获取 nameA 和 nameC
            const groupInfo = groupId ? groupMap[groupId] : null;
            groups[groupName] = {
              name: groupName,
              nameA: groupInfo ? groupInfo.nameA : groupName,
              nameC: groupInfo ? groupInfo.nameC : "",
              items: [],
            };
          }
          groups[groupName].items.push(item);
        });

        const groupedGrammar = Object.values(groups);

        this.setData({
          grammarList: list,
          groupedGrammar,
          loading: false
        });
      });
  },

  goToAddGrammar: function () {
    wx.navigateTo({ url: "/pages/grammar/add-grammar/add-grammar" });
  },

  showGrammarDetail: function (e) {
    const item = e.currentTarget.dataset.item;
    wx.showActionSheet({
      itemList: ["查看详情", "编辑", "删除"],
      success: (res) => {
        if (res.tapIndex === 0) this.viewDetail(item);
        else if (res.tapIndex === 1) this.editGrammar(item);
        else if (res.tapIndex === 2) this.deleteGrammar(item);
      },
    });
  },

  viewDetail: function (item) {
    wx.navigateTo({
      url: `/pages/grammar/detail/detail?id=${item._id}`,
    });
  },

  editGrammar: function (item) {
    wx.navigateTo({
      url: `/pages/grammar/add-grammar/add-grammar?id=${item._id}`,
    });
  },

  deleteGrammar: function (item) {
    const openid = this.getOpenid();
    if (!openid) {
      wx.showToast({ title: "请先登录", icon: "none" });
      return;
    }

    wx.showModal({
      title: "确认删除",
      content: `确定要删除"${item.title}"吗？`,
      success: (res) => {
        if (res.confirm) {
          // 先验证该语法是否属于当前用户
          db.collection("grammar")
            .doc(item._id)
            .get()
            .then((grammarRes) => {
              if (grammarRes.data._openid !== openid) {
                wx.showToast({ title: "无权删除他人的语法", icon: "none" });
                return;
              }
              return db.collection("grammar").doc(item._id).remove();
            })
            .then(() => {
              wx.showToast({ title: "删除成功", icon: "success" });
              this.loadGrammar();
            });
        }
      },
    });
  },
});
