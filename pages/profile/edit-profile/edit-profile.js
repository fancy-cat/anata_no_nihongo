Page({
  data: {
    nickname: '',
    goal: ''
  },

  onLoad: function () {
    const userInfo = wx.getStorageSync('userInfo')
    if (userInfo) {
      this.setData({
        nickname: userInfo.nickname || '',
        goal: userInfo.goal || ''
      })
    }
  },

  onNicknameInput: function (e) {
    this.setData({ nickname: e.detail.value })
  },

  onGoalInput: function (e) {
    this.setData({ goal: e.detail.value })
  },

  goBack: function () {
    wx.navigateBack()
  },

  submitInfo: function () {
    const userInfo = wx.getStorageSync('userInfo') || {}
    userInfo.nickname = this.data.nickname.trim()
    userInfo.goal = this.data.goal.trim()

    wx.setStorageSync('userInfo', userInfo)

    wx.showToast({ title: '保存成功', icon: 'success' })
    setTimeout(() => wx.navigateBack(), 1000)
  }
})
