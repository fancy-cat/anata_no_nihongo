const db = wx.cloud.database();

Page({
  data: {
    tips: [],
    loading: false,
    showModal: false,
    isEdit: false,
    editingId: '',
    formTitle: '',
    formContent: '',
    formImage: '',
    expandedTips: {},
    isAdmin: false,
  },

  onLoad: function () {
    this.checkAndInitTips();
    this.checkAdmin();
  },

  checkAndInitTips: function () {
    const that = this;
    // 尝试查询 tips 集合，如果集合不存在则给出提示
    db.collection('tips').count()
      .then(() => {
        that.loadTips();
      })
      .catch((err) => {
        console.log('tips 集合不存在，请在云开发控制台创建 tips 集合');
        wx.showModal({
          title: '提示',
          content: 'tips 集合不存在，请在微信云开发控制台创建名为 "tips" 的集合，权限设置为"所有用户可读写"',
          showCancel: false,
          confirmText: '知道了'
        });
      });
  },

  checkAdmin: function () {
    // 简单判断：实际项目中可以根据用户身份判断
    const adminOpenids = ['oXXXX-admin-openid']; // 可配置管理员 openid
    const openid = wx.getStorageSync('openid');
    // 临时：所有人都可以编辑，后续可改为权限控制
    this.setData({ isAdmin: true });
  },

  loadTips: function () {
    const that = this;
    this.setData({ loading: true });

    db.collection('tips')
      .orderBy('order', 'asc')
      .get()
      .then((res) => {
        that.setData({
          tips: res.data,
          loading: false,
        });
      })
      .catch((err) => {
        console.error('加载秘籍失败', err);
        that.setData({ loading: false });
      });
  },

  toggleTip: function (e) {
    const id = e.currentTarget.dataset.id;
    const expanded = this.data.expandedTips;
    expanded[id] = !expanded[id];
    this.setData({ expandedTips: expanded });
  },

  showAddModal: function () {
    this.setData({
      showModal: true,
      isEdit: false,
      editingId: '',
      formTitle: '',
      formContent: '',
      formImage: '',
    });
  },

  hideModal: function () {
    this.setData({
      showModal: false,
      isEdit: false,
      editingId: '',
      formTitle: '',
      formContent: '',
      formImage: '',
    });
  },

  onTitleInput: function (e) {
    this.setData({ formTitle: e.detail.value });
  },

  onContentInput: function (e) {
    this.setData({ formContent: e.detail.value });
  },

  chooseImage: function () {
    const that = this;
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFilePath = res.tempFilePaths[0];
        wx.showLoading({ title: '上传中...' });

        // 上传图片到云存储
        const cloudPath = `tips/${Date.now()}-${Math.random().toString(36).substr(2, 9)}.png`;
        wx.cloud
          .uploadFile({
            cloudPath: cloudPath,
            filePath: tempFilePath,
          })
          .then((uploadRes) => {
            wx.hideLoading();
            that.setData({ formImage: uploadRes.fileID });
          })
          .catch((err) => {
            wx.hideLoading();
            console.error('上传失败', err);
            // 上传失败使用本地路径预览
            that.setData({ formImage: tempFilePath });
            wx.showToast({ title: '上传失败，使用本地图片', icon: 'none' });
          });
      },
    });
  },

  removeImage: function () {
    this.setData({ formImage: '' });
  },

  submitTip: function () {
    const { editingId, formTitle, formContent, formImage, isEdit } = this.data;

    wx.showLoading({ title: '保存中...' });

    const data = {
      title: formTitle.trim(),
      content: formContent.trim(),
      image: formImage,
      icon: this.getIconForTitle(formTitle),
      order: Date.now(),
      updateDate: new Date(),
    };

    if (isEdit && editingId) {
      // 编辑模式
      db.collection('tips')
        .doc(editingId)
        .update({ data })
        .then(() => {
          wx.hideLoading();
          wx.showToast({ title: '保存成功', icon: 'success' });
          this.hideModal();
          this.loadTips();
        })
        .catch((err) => {
          wx.hideLoading();
          wx.showToast({ title: '保存失败', icon: 'none' });
          console.error(err);
        });
    } else {
      // 新增模式
      data.createDate = new Date();
      db.collection('tips')
        .add({ data })
        .then(() => {
          wx.hideLoading();
          wx.showToast({ title: '添加成功', icon: 'success' });
          this.hideModal();
          this.loadTips();
        })
        .catch((err) => {
          wx.hideLoading();
          wx.showToast({ title: '添加失败', icon: 'none' });
          console.error(err);
        });
    }
  },

  getIconForTitle: function (title) {
    const icons = ['📝', '🎯', '📚', '🔊', '💡', '✨', '🌟', '📖'];
    return icons[Math.floor(Math.random() * icons.length)];
  },

  editTip: function (e) {
    const item = e.currentTarget.dataset.item;
    this.setData({
      showModal: true,
      isEdit: true,
      editingId: item._id,
      formTitle: item.title || '',
      formContent: item.content || '',
      formImage: item.image || '',
    });
  },

  deleteTip: function (e) {
    const id = e.currentTarget.dataset.id;
    const that = this;

    wx.showModal({
      title: '确认删除',
      content: '确定要删除这个秘籍吗？',
      success: (res) => {
        if (res.confirm) {
          db.collection('tips')
            .doc(id)
            .remove()
            .then(() => {
              wx.showToast({ title: '已删除', icon: 'success' });
              that.loadTips();
            })
            .catch((err) => {
              wx.showToast({ title: '删除失败', icon: 'none' });
              console.error(err);
            });
        }
      },
    });
  },

  previewImage: function (e) {
    const src = e.currentTarget.dataset.src;
    wx.previewImage({
      current: src,
      urls: [src],
    });
  },
});
