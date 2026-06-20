import React from 'react'
import { Layout, Menu, Avatar, Dropdown, Button } from 'antd'
import {
  DashboardOutlined,
  FileTextOutlined,
  MessageOutlined,
  ToolOutlined,
  SettingOutlined,
  HistoryOutlined,
  LogoutOutlined,
  UserOutlined
} from '@ant-design/icons'
import { useNavigate, useLocation, Outlet } from 'react-router-dom'
import useAuthStore from '../store/auth'

const { Header, Sider, Content } = Layout

const roleMenuMap = {
  admin: [
    { key: '/dashboard', icon: <DashboardOutlined />, label: '统计概览' },
    { key: '/warranty-cards', icon: <FileTextOutlined />, label: '保修卡管理' },
    { key: '/follow-up', icon: <MessageOutlined />, label: '问题跟进' },
    { key: '/provider-handle', icon: <ToolOutlined />, label: '服务商处理' },
    { key: '/admin', icon: <SettingOutlined />, label: '管理设置' },
    { key: '/logs', icon: <HistoryOutlined />, label: '操作记录' }
  ],
  customer_service: [
    { key: '/dashboard', icon: <DashboardOutlined />, label: '统计概览' },
    { key: '/warranty-cards', icon: <FileTextOutlined />, label: '保修卡管理' },
    { key: '/follow-up', icon: <MessageOutlined />, label: '问题跟进' },
    { key: '/logs', icon: <HistoryOutlined />, label: '操作记录' }
  ],
  service_provider: [
    { key: '/dashboard', icon: <DashboardOutlined />, label: '统计概览' },
    { key: '/provider-handle', icon: <ToolOutlined />, label: '我的工单' }
  ]
}

const AppLayout = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout } = useAuthStore()

  const menuItems = user ? roleMenuMap[user.role] || [] : []

  const userMenu = {
    items: [
      {
        key: 'logout',
        icon: <LogoutOutlined />,
        label: '退出登录',
        onClick: () => {
          logout()
          navigate('/login')
        }
      }
    ]
  }

  const roleName = {
    admin: '管理员',
    customer_service: '客服',
    service_provider: '服务商'
  }

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider collapsible width={220} style={{ background: '#001529' }}>
        <div style={{ 
          height: 64, 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          color: 'white',
          fontSize: 16,
          fontWeight: 'bold',
          borderBottom: '1px solid rgba(255,255,255,0.1)'
        }}>
          售后管理平台
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
        />
      </Sider>
      <Layout>
        <Header style={{ 
          background: '#fff', 
          padding: '0 24px', 
          display: 'flex', 
          justifyContent: 'space-between',
          alignItems: 'center',
          boxShadow: '0 1px 4px rgba(0,21,41,.08)'
        }}>
          <div style={{ fontSize: 18, fontWeight: 500 }}>
            电子保修卡与售后跟进平台
          </div>
          <Dropdown menu={userMenu}>
            <div style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Avatar icon={<UserOutlined />} />
              <span>
                {user?.full_name} 
                <span style={{ color: '#999', marginLeft: 8 }}>
                  ({roleName[user?.role]})
                </span>
              </span>
            </div>
          </Dropdown>
        </Header>
        <Content style={{ margin: '24px', padding: 0 }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  )
}

export default AppLayout
