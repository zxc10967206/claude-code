export const translations = {
  zh: {
    // Navbar
    dashboard: "仪表板",
    remoteControl: "远程控制",
    back: "返回",

    // Dashboard
    noSessions: "暂无会话",
    noEnvironments: "暂无环境",

    // Sessions
    sessions: "会话",
    createSession: "创建会话",
    sessionId: "会话ID",
    status: "状态",
    created: "创建时间",
    updated: "更新时间",

    // Environments
    environments: "环境",
    environment: "环境",
    online: "在线",
    offline: "离线",
    lastSeen: "最后在线",

    // Status
    active: "活跃",
    idle: "空闲",
    disconnected: "已断开",
    connecting: "连接中",

    // Actions
    cancel: "取消",
    confirm: "确认",
    save: "保存",
    delete: "删除",
    edit: "编辑",
    view: "查看",

    // Messages
    loading: "加载中...",
    error: "错误",
    success: "成功",

    // ACP
    acpAgent: "ACP代理",

    // Identity
    identity: "身份",
    tokens: "令牌",

    // New Session Dialog
    newSession: "新建会话",
    sessionTitle: "会话标题",
    environmentSelect: "环境",
    create: "创建",

    // Token Manager
    tokenManager: "令牌管理",
    addToken: "添加令牌",
    tokenLabel: "令牌标签",
    tokenValue: "令牌值",
    tokenActive: "活跃",
    setActive: "设为活跃",
    remove: "移除",
    noToken: "无令牌",
  },
  en: {
    // Navbar
    dashboard: "Dashboard",
    remoteControl: "Remote Control",
    back: "Back",

    // Dashboard
    noSessions: "No sessions",
    noEnvironments: "No environments",

    // Sessions
    sessions: "Sessions",
    createSession: "Create Session",
    sessionId: "Session ID",
    status: "Status",
    created: "Created",
    updated: "Updated",

    // Environments
    environments: "Environments",
    environment: "Environment",
    online: "Online",
    offline: "Offline",
    lastSeen: "Last seen",

    // Status
    active: "Active",
    idle: "Idle",
    disconnected: "Disconnected",
    connecting: "Connecting",

    // Actions
    cancel: "Cancel",
    confirm: "Confirm",
    save: "Save",
    delete: "Delete",
    edit: "Edit",
    view: "View",

    // Messages
    loading: "Loading...",
    error: "Error",
    success: "Success",

    // ACP
    acpAgent: "ACP Agent",

    // Identity
    identity: "Identity",
    tokens: "Tokens",

    // New Session Dialog
    newSession: "New Session",
    sessionTitle: "Session Title",
    environmentSelect: "Environment",
    create: "Create",

    // Token Manager
    tokenManager: "Token Manager",
    addToken: "Add Token",
    tokenLabel: "Token Label",
    tokenValue: "Token Value",
    tokenActive: "Active",
    setActive: "Set Active",
    remove: "Remove",
    noToken: "No Token",
  },
};

export type Language = keyof typeof translations;
export type TranslationKey = keyof typeof translations.en;