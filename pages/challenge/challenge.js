const app = getApp();
const db = wx.cloud.database();

Page({
  data: {
    mode: 'random',
    groups: [],
    groupIndex: 0,
    questionType: 'zh2ja',
  },

  onLoad: function () {
    this.loadGroups();
  },

  getOpenid: function () {
    return app.globalData.openid || wx.getStorageSync('openid');
  },

  loadGroups: function () {
    const openid = this.getOpenid();
    if (!openid) return;

    db.collection('grammar_groups')
      .where({ _openid: openid })
      .orderBy('createDate', 'asc')
      .get()
      .then((res) => {
        const groups = res.data.map((item) => ({
          value: item._id,
          label: item.name || (item.nameA + (item.nameC ? ':' + item.nameC : '')),
        }));
        if (groups.length > 0) {
          groups.unshift({ value: 'all', label: '全部分组' });
        }
        this.setData({ groups });
      });
  },

  onModeChange: function (e) {
    this.setData({
      mode: e.currentTarget.dataset.mode,
      groupIndex: e.currentTarget.dataset.mode === 'group' ? 1 : 0,
    });
  },

  onGroupChange: function (e) {
    this.setData({ groupIndex: e.detail.value });
  },

  onTypeChange: function (e) {
    this.setData({
      questionType: e.currentTarget.dataset.type,
    });
  },

  startChallenge: function () {
    const { mode, groupIndex, groups, questionType } = this.data;

    if (groups.length === 0) {
      wx.showToast({ title: '请先添加语法', icon: 'none' });
      return;
    }

    const selectedGroup = groups[groupIndex];
    const groupId = selectedGroup.value === 'all' ? '' : selectedGroup.value;

    wx.navigateTo({
      url: `/pages/challenge/quiz/quiz?mode=${mode}&groupId=${groupId}&questionType=${questionType}`,
    });
  },

  exitChallenge: function () {
    wx.switchTab({
      url: '/pages/profile/profile',
    });
  },
});
