const app = getApp();
const db = wx.cloud.database();

Page({
  data: {
    grammarList: [],
    groupedGrammar: [],
    searchKey: "",
    loading: false,
    expandedGroups: {},
    showSearchBox: false,
    searchBtnLeft: 30,
    searchBtnTop: 100,
    isDragging: false,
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

  toggleSearchExpand: function () {
    // 如果正在拖拽，不触发点击事件
    if (this.data.isDragging) {
      return;
    }
    this.setData({
      showSearchBox: !this.data.showSearchBox
    });
  },

  closeSearchBox: function () {
    this.setData({
      showSearchBox: false
    });
  },

  onSearchBtnTouchStart: function () {
    this.setData({ isDragging: false });
  },

  onSearchBtnMove: function (e) {
    // 移动距离超过阈值，标记为拖拽
    this.setData({ isDragging: true });

    const { pageX, pageY } = e.touches[0];
    const windowWidth = wx.getSystemInfoSync().windowWidth;
    const windowHeight = wx.getSystemInfoSync().windowHeight;
    const btnWidth = 80;
    const btnHeight = 80;

    let newLeft = pageX - btnWidth / 2;
    let newTop = pageY - btnHeight / 2;

    // 限制边界
    if (newLeft < 0) newLeft = 0;
    if (newLeft > windowWidth - btnWidth) newLeft = windowWidth - btnWidth;
    if (newTop < 0) newTop = 0;
    if (newTop > windowHeight - btnHeight) newTop = windowHeight - btnHeight;

    this.setData({
      searchBtnLeft: newLeft * 750 / windowWidth,
      searchBtnTop: newTop * 750 / windowHeight
    });
  },

  onSearchBtnTouchEnd: function () {
    setTimeout(() => {
      this.setData({ isDragging: false });
    }, 100);
  },

  loadGrammar: function () {
    this.setData({ loading: true });

    const openid = this.getOpenid();

    db.collection("grammar")
      .where({ _openid: openid })
      .orderBy("createDate", "desc")
      .get()
      .then((grammarRes) => {
        const list = grammarRes.data.map((item) => {
          const date = new Date(item.createDate);
          return {
            ...item,
            createDate: `${date.getMonth() + 1}/${date.getDate()}`,
          };
        });

        // 构建分组
        const groups = {};
        list.forEach((item) => {
          const groupName = item.groupName || "未分组";

          if (!groups[groupName]) {
            groups[groupName] = {
              name: groupName,
              nameA: item.groupNameA || groupName,
              nameC: item.groupNameC || "",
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

  onSearchInput: function (e) {
    this.setData({ searchKey: e.detail.value });
  },

  searchGrammar: function () {
    if (!this.data.searchKey.trim()) {
      this.loadGrammar();
      this.setData({ showSearchBox: false });
      return;
    }
    this.setData({ loading: true });

    const openid = this.getOpenid();

    // 搜索时只查询匹配的语法，不加载全部分组
    db.collection("grammar")
      .where({
        _openid: openid,
        title: db.RegExp({ regexp: this.data.searchKey, options: "i" }),
      })
      .get()
      .then((grammarRes) => {
        const list = grammarRes.data.map((item) => {
          const date = new Date(item.createDate);
          return {
            ...item,
            createDate: `${date.getMonth() + 1}/${date.getDate()}`,
          };
        });

        // 只构建有结果的分组
        const groups = {};
        list.forEach((item) => {
          const groupName = item.groupName || "未分组";

          if (!groups[groupName]) {
            groups[groupName] = {
              name: groupName,
              nameA: item.groupNameA || groupName,
              nameC: item.groupNameC || "",
              items: [],
            };
          }
          groups[groupName].items.push(item);
        });

        const groupedGrammar = Object.values(groups);

        // 搜索时展开所有有结果的分组
        const expandedGroups = {};
        groupedGrammar.forEach((g) => {
          expandedGroups[g.name] = true;
        });

        this.setData({
          grammarList: list,
          groupedGrammar,
          expandedGroups,
          loading: false
        });
      })
      .catch((err) => {
        console.error("搜索语法失败", err);
        this.setData({ loading: false });
      });
  },

  goToAddGrammar: function () {
    wx.navigateTo({ url: "/pages/grammar/add-grammar/add-grammar" });
  },

  viewDetail: function (e) {
    const item = e.currentTarget.dataset.item;
    wx.navigateTo({
      url: `/pages/grammar/detail/detail?id=${item._id}`,
    });
  },

  showDeleteConfirm: function (e) {
    const item = e.currentTarget.dataset.item;
    wx.showModal({
      title: "确认删除",
      content: `确定要删除"${item.title}"吗？`,
      success: (res) => {
        if (res.confirm) {
          this.deleteGrammar(item);
        }
      },
    });
  },

  deleteGrammar: function (item) {
    wx.showLoading({ title: "删除中..." });

    db.collection("grammar")
      .doc(item._id)
      .remove()
      .then(() => {
        wx.hideLoading();
        wx.showToast({ title: "删除成功", icon: "success" });
        this.loadGrammar();
      })
      .catch((err) => {
        wx.hideLoading();
        wx.showToast({ title: "删除失败", icon: "none" });
        console.error(err);
      });
  },
});
