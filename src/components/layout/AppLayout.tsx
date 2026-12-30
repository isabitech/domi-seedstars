import React, { useState, useEffect } from 'react';
import { Layout, Menu, Typography, Button, Space, Avatar, Drawer } from 'antd';
import type { MenuProps } from 'antd';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { 
  DashboardOutlined,
  DeleteOutlined,
  BankOutlined,
  FileTextOutlined,
  SettingOutlined,
  LogoutOutlined,
  UserOutlined,
  HomeOutlined,
  RiseOutlined,
  DollarOutlined,
  FileDoneOutlined,
  CalendarOutlined,
  MenuOutlined,
  TeamOutlined,
  WalletOutlined,
  SwapOutlined,
  HistoryOutlined,
  UserAddOutlined
} from '@ant-design/icons';
import { useGetMe } from '../../hooks/Auth/useGetMe';
import { useLogout } from '../../hooks/Auth/useLogout';
import { BranchSwitcher } from './BranchSwitcher';
import { NotificationBell } from './NotificationBell';

const { Header, Sider, Content } = Layout;
const { Title, Text } = Typography;

export const AppLayout: React.FC = () => {
  const { data: currentUser } = useGetMe();
  const logoutMutation = useLogout();
  const navigate = useNavigate();
  const location = useLocation();

  const user = currentUser?.data

  // State management for mobile responsiveness
  const [collapsed, setCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileDrawerVisible, setMobileDrawerVisible] = useState(false);

  // Handle responsive behavior
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth <= 768;
      setIsMobile(mobile);
      
      // Auto-collapse sidebar on tablet/small desktop screens
      if (window.innerWidth <= 1024 && window.innerWidth > 768) {
        setCollapsed(true);
      } else if (window.innerWidth > 1024) {
        setCollapsed(false);
      }
    };

    // Initial check
    handleResize();

    // Add event listener
    window.addEventListener('resize', handleResize);

    // Cleanup
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleLogout = async () => {
    try {
      await logoutMutation.mutateAsync();
      navigate('/login');
    } catch {
      // Even if logout fails on server, clear local data and redirect
      navigate('/login');
    }
  };

  // Get current path for menu selection
  const getCurrentKey = (): string => {
    const path = location.pathname;
    if (path.includes('/dashboard')) return 'dashboard';
    if (path.includes('/cashbook')) return 'cashbook';
    if (path.includes('/predictions')) return 'predictions';
    if (path.includes('/online-cih')) return 'online-cih';
    if (path.includes('/bank-statements')) return 'bank-statements';
    if (path.includes('/branch-savings-register')) return 'savings-register';
    if (path.includes('/branch-loan-register')) return 'loan-register';
    if (path.includes('/disbursement-roll')) return 'disbursement-roll';
    if (path.includes('/loans')) return 'loans';
    if (path.includes('/ajo-withdrawals')) return 'ajo-withdrawals';
    if (path.includes('/ajo-clients')) return 'ajo-clients';
    if (path.includes('/reg-clients')) return 'reg-clients';
    if (path.includes('/activity-log')) return 'activity-log';
    if (path.includes('/recycle-bin')) return 'recycle-bin';
    if (path.includes('/clients')) return 'clients';
    if (path.includes('/staff-information')) return 'staff-information';
    if (path.includes('/investor-information')) return 'investor-information';
    if (path.includes('/branches')) return location.search.includes('tab=users') ? 'users' : 'branches';
    if (path.includes('/daily-report')) return 'daily-report';
    if (path.includes('/daily-operations')) return 'daily-operations';
    if (path.includes('/reports/daily')) return 'daily-report';
    if (path.includes('/reports')) return 'reports';
    if (path.includes('/ho-operations')) return 'ho-operations';
    if (path.includes('/ho-abiye-report')) return 'ho-abiye-report';
    if (path.includes('/branch-abiye-report')) return 'branch-abiye-report';
    if (path.includes('/settings')) return 'settings';
    return 'dashboard';
  };

  // Menu items based on user role
  const getMenuItems = (): MenuProps['items'] => {
    const baseItems = [
      {
        key: 'dashboard',
        icon: <DashboardOutlined />,
        label: 'Dashboard',
        onClick: () => {
          if (user?.role === 'HO') {
            navigate('/app/dashboard');
          } else if (user?.role === 'BR') {
            navigate('/app/dashboard/branch');
          } else{
            navigate('/app/dashboard');
          }
        },
      },
    ];

    if (user?.role === 'HO') {
      return [
        ...baseItems,
        {
          key: 'daily-report',
          icon: <FileTextOutlined />,
          label: 'Branch Daily Report',
          onClick: () => navigate('/app/reports/daily'),
        },
        {
          key: 'branches',
          icon: <BankOutlined />,
          label: 'Branch Management',
          onClick: () => navigate('/app/branches'),
        },
        ...(user.isAdmin ? [{
          key: 'users',
          icon: <UserAddOutlined />,
          label: 'User Management',
          onClick: () => navigate('/app/branches?tab=users'),
        }] : []),
        ...(user.permissions?.includes('staff:manage') ? [{
          key: 'staff-information',
          icon: <TeamOutlined />,
          label: 'Staff Information',
          onClick: () => navigate('/app/staff-information'),
        }] : []),
        ...(user.isAdmin ? [{
          key: 'investor-information',
          icon: <TeamOutlined />,
          label: 'Investor Information',
          onClick: () => navigate('/app/investor-information'),
        }] : []),
        {
          key: 'clients',
          icon: <TeamOutlined />,
          label: 'Client Management',
          onClick: () => navigate('/app/clients'),
        },
        ...(user?.permissions?.includes('loans:view') ? [{
          key: 'loans',
          icon: <FileDoneOutlined />,
          label: 'Loan Processing',
          onClick: () => navigate('/app/loans'),
        }] : []),
        ...(user?.permissions?.includes('loans:view') ? [{
          key: 'disbursement-roll',
          icon: <FileTextOutlined />,
          label: 'Disbursement Roll',
          onClick: () => navigate('/app/disbursement-roll'),
        }] : []),
        {
          key: 'reg-clients',
          icon: <SwapOutlined />,
          label: 'Reg Clients',
          onClick: () => navigate('/app/reg-clients'),
        },
        {
          key: 'ajo-clients',
          icon: <TeamOutlined />,
          label: 'Ajo Client Information',
          onClick: () => navigate('/app/ajo-clients'),
        },
        ...(user?.permissions?.includes('ajo-withdrawals:view') ? [{
          key: 'ajo-withdrawals',
          icon: <WalletOutlined />,
          label: 'Ajo Withdrawal',
          onClick: () => navigate('/app/ajo-withdrawals'),
        }] : []),
        {
          key: 'ho-operations',
          icon: <HomeOutlined />,
          label: 'HO Operations',
          onClick: () => navigate('/app/ho-operations'),
        },
        {
          key: 'reports-overview',
          icon: <FileTextOutlined />,
          label: 'Reports Overview',
          onClick: () => navigate('/app/reports'),
        },
        {
          key: 'ho-abiye-report',
          icon: <FileTextOutlined />,
          label: 'Abiye Report',
          onClick: () => navigate('/app/ho-abiye-report'),
        },
        ...(user.permissions?.includes('audit:view') ? [{
          key: 'activity-log',
          icon: <HistoryOutlined />,
          label: 'Activity Log',
          onClick: () => navigate('/app/activity-log'),
        }] : []),
        {
          key: 'recycle-bin',
          icon: <DeleteOutlined />,
          label: 'Recycle Bin',
          onClick: () => navigate('/app/recycle-bin'),
        },
        
        // {
        //   key: 'settings',
        //   icon: <SettingOutlined />,
        //   label: 'Settings',
        //   onClick: () => navigate('/app/settings'),
        // },
      ];
    } else {
      // Branch user menu
      return [
        ...baseItems,
        {
          key: 'cashbook',
          icon: <FileTextOutlined />,
          label: 'Daily Cashbook',
          onClick: () => navigate('/app/cashbook'),
        },
        {
          key: 'bank-statements',
          icon: <BankOutlined />,
          label: 'Bank Statements',
          onClick: () => navigate('/app/bank-statements'),
        },
        // {
        //   key: 'predictions',
        //   icon: <RiseOutlined />,
        //   label: 'Predictions',
        //   onClick: () => navigate('/app/predictions'),
        // },
        {
          key: 'online-cih',
          icon: <DollarOutlined />,
          label: 'Online CIH',
          onClick: () => navigate('/app/online-cih'),
        },
        {
          key: 'daily-operations',
          icon: <CalendarOutlined />,
          label: 'Daily Operations',
          onClick: () => navigate('/app/daily-operations'),
        },
        {
          key: 'daily-report',
          icon: <FileTextOutlined />,
          label: 'Daily Report',
          onClick: () => navigate('/app/daily-report'),
        },
        {
          key: 'clients',
          icon: <TeamOutlined />,
          label: 'Client Information',
          onClick: () => navigate('/app/clients'),
        },
        ...(user?.permissions?.includes('loans:view') ? [{
          key: 'loans',
          icon: <FileDoneOutlined />,
          label: 'Loan Processing',
          onClick: () => navigate('/app/loans'),
        }] : []),
        {
          key: 'reg-clients',
          icon: <SwapOutlined />,
          label: 'Reg Clients',
          onClick: () => navigate('/app/reg-clients'),
        },
        {
          key: 'ajo-clients',
          icon: <TeamOutlined />,
          label: 'Ajo Client Information',
          onClick: () => navigate('/app/ajo-clients'),
        },
        ...(user?.permissions?.includes('ajo-withdrawals:view') ? [{
          key: 'ajo-withdrawals',
          icon: <WalletOutlined />,
          label: 'Ajo Withdrawal',
          onClick: () => navigate('/app/ajo-withdrawals'),
        }] : []),
        {
          key: 'savings-register',
          icon: <FileTextOutlined />,
          label: 'Savings Register',
          onClick: () => navigate('/app/branch-savings-register'),
        },
        {
          key: 'loan-register',
          icon: <FileTextOutlined />,
          label: 'Loan Register',
          onClick: () => navigate('/app/branch-loan-register'),
        },
        ...(user?.permissions?.includes('loans:view') ? [{
          key: 'disbursement-roll',
          icon: <FileTextOutlined />,
          label: 'Disbursement Roll',
          onClick: () => navigate('/app/disbursement-roll'),
        }] : []),
        {
          key: 'branch-abiye-report',
          icon: <FileTextOutlined />,
          label: 'Abiye Report',
          onClick: () => navigate('/app/branch-abiye-report'),
        },
        {
          key: 'recycle-bin',
          icon: <DeleteOutlined />,
          label: 'Recycle Bin',
          onClick: () => navigate('/app/recycle-bin'),
        },
      ];
    }
  };

  const getPageTitle = (): string => {
    const path = location.pathname;
    const titles: Record<string, string> = {
      '/app/dashboard': user?.role === 'HO' ? 'Head Office Dashboard' : 'Branch Dashboard',
      '/app/dashboard/branch': 'Branch Dashboard',
      '/app/branches': 'Branch Management',
      '/app/staff-information': 'Staff Information',
      '/app/investor-information': 'Investor Information',
      '/app/ho-operations': 'HO Operations',
      '/app/cashbook': 'Daily Cashbook',
      '/app/daily-operations': 'Daily Operations',
      '/app/daily-report': ' Daily Branch Report',
      '/app/predictions': 'Predictions',
      '/app/online-cih': 'Online CIH',
      '/app/clients': user?.role === 'HO' ? 'Client Management' : 'Client Information',
      '/app/ajo-clients': 'Ajo Client Information',
      '/app/reg-clients': 'Moved to Reg Clients',
      '/app/activity-log': 'Head Office Activity Log',
      '/app/recycle-bin': 'Recycle Bin',
      '/app/bank-statements': 'Bank Statements',
      '/app/branch-savings-register': 'Savings Register',
      '/app/branch-loan-register': 'Loan Register',
      '/app/disbursement-roll': 'Disbursement Roll',
      '/app/branch-abiye-report': 'Abiye Report',
      '/app/ho-abiye-report': 'Abiye Report - HO Dashboard',
      '/app/reports': 'Reports & Analytics',
      '/app/reports/daily': 'Branch Daily Report',
      // '/app/settings': 'System Settings',
    };
    
    if (path.includes('/branches/') && path.includes('/clients')) {
      return 'Branch Clients';
    }

    if (path.startsWith('/app/loans')) return 'Loan Processing';
    if (path.startsWith('/app/ajo-withdrawals')) return 'Ajo Withdrawal';

    return titles[path] || 'Dashboard';
  };

  // Mobile menu handlers
  const showMobileDrawer = () => {
    setMobileDrawerVisible(true);
  };

  const closeMobileDrawer = () => {
    setMobileDrawerVisible(false);
  };

  const handleMobileMenuClick = (clickHandler: () => void) => {
    return () => {
      clickHandler();
      closeMobileDrawer();
    };
  };

  // Mobile-optimized menu items
  const getMobileMenuItems = (): MenuProps['items'] => {
    const items = getMenuItems();
    return items?.map(item => {
      if (item && 'onClick' in item) {
        return {
          ...item,
          onClick: item.onClick ? handleMobileMenuClick(item.onClick as () => void) : undefined,
        };
      }
      return item;
    });
  };

  return (
    <Layout style={{ height: '100vh' }}>
      {/* Desktop/Tablet Sidebar */}
      {!isMobile && (
        <Sider
          collapsible
          collapsed={collapsed}
          onCollapse={setCollapsed}
          theme="light"
          style={{
            boxShadow: '2px 0 8px rgba(0,0,0,0.1)',
            minHeight: '100vh',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
          }}
          breakpoint="lg"
          collapsedWidth={isMobile ? 0 : 80}
        >
          <div style={{ 
            padding: collapsed ? '8px' : '16px', 
            textAlign: 'center', 
            borderBottom: '1px solid #f0f0f0',
            flexShrink: 0,
          }}>
            {!collapsed ? (
              <>
                <Title level={4} style={{ margin: 0, color: '#1890ff' }}>
                  Dominion
                </Title>
                <Text type="secondary" style={{ fontSize: '12px' }}>
                  Seedstars Nig LTD
                </Text>
              </>
            ) : (
              <Title level={5} style={{ margin: 0, color: '#1890ff', fontSize: '14px' }}>
                D
              </Title>
            )}
          </div>
          
          <div style={{ 
            flex: 1, 
            overflowY: 'auto',
            overflowX: 'hidden',
            paddingTop: '16px',
            marginBottom: '50px'
          }}>
            <Menu
              mode="inline"
              selectedKeys={[getCurrentKey()]}
              items={getMenuItems()}
              style={{ border: 'none', height: '100%' }}
              inlineCollapsed={collapsed}
            />
          </div>
        </Sider>
      )}

      {/* Mobile Drawer Sidebar */}
      <Drawer
        title={
          <div style={{ textAlign: 'center' }}>
            <Title level={4} style={{ margin: 0, color: '#1890ff' }}>
              Dominion
            </Title>
            <Text type="secondary" style={{ fontSize: '12px' }}>
              Seedstars Nig LTD
            </Text>
          </div>
        }
        placement="left"
        onClose={closeMobileDrawer}
        open={mobileDrawerVisible}
        bodyStyle={{ 
          padding: 0,
          height: '100%',
          overflowY: 'auto'
        }}
        width={280}
      >
        <Menu
          mode="inline"
          selectedKeys={[getCurrentKey()]}
          items={getMobileMenuItems()}
          style={{ border: 'none', height: '100%' }}
        />
      </Drawer>
      
      <Layout>
        <Header
          style={{
            background: '#fff',
            padding: isMobile ? '0 16px' : '0 24px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            width: '100%',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            {isMobile && (
              <Button
                type="text"
                icon={<MenuOutlined />}
                onClick={showMobileDrawer}
                style={{ padding: '4px 8px' }}
              />
            )}
            <Title level={isMobile ? 4 : 3} style={{ margin: 0 }}>
              {isMobile ? (user?.role === 'HO' ? 'Head Office' : `${user?.branchName || 'Branch'} Branch`) : getPageTitle()}
            </Title>
          </div>
          
          <Space size={isMobile ? 'small' : 'middle'}>
            <BranchSwitcher />
            <NotificationBell />
            {!isMobile && <Avatar icon={<UserOutlined />} />}
            {!isMobile && (
              <Space direction="vertical" size={0}>
                <Text strong>{user?.username}</Text>
              </Space>
            )}
            {!isMobile && (
              <span className="text-black">
                <p>{user?.role === 'HO' ? 'Head Office' : `Branch: ${user?.branchName || 'Branch User'} `}</p>
              </span>
            )}
            <Button 
              type="text" 
              icon={<LogoutOutlined />}
              onClick={handleLogout}
              size={isMobile ? 'small' : 'middle'}
            >
              {!isMobile && 'Logout'}
            </Button>
          </Space>
        </Header>
        
        <Content
          style={{
            padding: isMobile ? '16px' : '24px',
            background: '#f5f5f5',
            overflow: 'auto',
          }}
        >
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
};