import React, { useEffect, useState } from 'react'
import {
  Form,
  Row,
  Col,
  Select,
  DatePicker,
  Input,
  Button,
  Table,
  Tag,
  Drawer,
  Descriptions,
  Timeline,
  message,
  Space,
  Spin,
  Card,
  Divider
} from 'antd'
import {
  SearchOutlined,
  ReloadOutlined,
  MessageOutlined,
  CommentOutlined,
  PhoneOutlined
} from '@ant-design/icons'
import dayjs from 'dayjs'
import api from '../api/index.js'
import useAuthStore from '../store/auth.js'

const { RangePicker } = DatePicker
const { Option } = Select
const { TextArea } = Input

const statusColorMap = {
  '待登记': 'blue',
  '待分派': 'orange',
  '处理中': 'processing',
  '待用户确认': 'warning',
  '已完成': 'success',
  '已关闭': 'default'
}

const statusOptions = [
  '待登记',
  '待分派',
  '处理中',
  '待用户确认',
  '已完成',
  '已关闭'
]

const FollowUp = () => {
  const { user } = useAuthStore()
  const [form] = Form.useForm()
  const [feedbackForm] = Form.useForm()
  const [communicationForm] = Form.useForm()

  const [loading, setLoading] = useState(false)
  const [dataSource, setDataSource] = useState([])

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerLoading, setDrawerLoading] = useState(false)
  const [currentRecord, setCurrentRecord] = useState(null)
  const [followUps, setFollowUps] = useState([])

  const [feedbackLoading, setFeedbackLoading] = useState(false)
  const [communicationLoading, setCommunicationLoading] = useState(false)

  useEffect(() => {
    fetchList()
  }, [])

  const fetchList = async (params = {}) => {
    setLoading(true)
    try {
      const res = await api.get('/cs/warranty-cards', { params })
      setDataSource(res.data || [])
    } catch (error) {
      console.error('获取保修卡列表失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = () => {
    const values = form.getFieldsValue()
    const params = {}
    if (values.status) params.status = values.status
    if (values.dateRange && values.dateRange.length === 2) {
      params.start_date = values.dateRange[0].format('YYYY-MM-DD')
      params.end_date = values.dateRange[1].format('YYYY-MM-DD')
    }
    if (values.serial_number) params.serial_number = values.serial_number
    if (values.keyword) params.keyword = values.keyword
    fetchList(params)
  }

  const handleReset = () => {
    form.resetFields()
    fetchList()
  }

  const handleFollow = async (record) => {
    setCurrentRecord(record)
    setDrawerOpen(true)
    setDrawerLoading(true)
    feedbackForm.resetFields()
    communicationForm.resetFields()
    try {
      const res = await api.get(`/cs/warranty-cards/${record.id}/follow-ups`)
      setFollowUps(res.data || [])
    } catch (error) {
      console.error('获取跟进记录失败:', error)
    } finally {
      setDrawerLoading(false)
    }
  }

  const refreshFollowUps = async () => {
    if (!currentRecord) return
    try {
      const res = await api.get(`/cs/warranty-cards/${currentRecord.id}/follow-ups`)
      setFollowUps(res.data || [])
    } catch (error) {
      console.error('刷新跟进记录失败:', error)
    }
  }

  const handleFeedbackSubmit = async () => {
    try {
      const values = await feedbackForm.validateFields()
      setFeedbackLoading(true)
      await api.post(`/cs/warranty-cards/${currentRecord.id}/feedback`, { content: values.content })
      message.success('反馈已添加')
      feedbackForm.resetFields()
      refreshFollowUps()
      fetchList()
    } catch (error) {
      if (error.errorFields) return
      console.error('添加反馈失败:', error)
    } finally {
      setFeedbackLoading(false)
    }
  }

  const handleCommunicationSubmit = async () => {
    try {
      const values = await communicationForm.validateFields()
      setCommunicationLoading(true)
      await api.post(`/cs/warranty-cards/${currentRecord.id}/communication`, { content: values.content })
      message.success('沟通记录已保存')
      communicationForm.resetFields()
      refreshFollowUps()
      fetchList()
    } catch (error) {
      if (error.errorFields) return
      console.error('保存沟通记录失败:', error)
    } finally {
      setCommunicationLoading(false)
    }
  }

  const getLastFollowUpTime = (record) => {
    return record.last_follow_up_at
      ? dayjs(record.last_follow_up_at).format('YYYY-MM-DD HH:mm:ss')
      : '-'
  }

  const columns = [
    {
      title: '序列号',
      dataIndex: 'serial_number',
      key: 'serial_number',
      width: 140
    },
    {
      title: '用户',
      dataIndex: 'user_name',
      key: 'user_name',
      width: 100
    },
    {
      title: '电话',
      dataIndex: 'user_phone',
      key: 'user_phone',
      width: 130
    },
    {
      title: '问题描述',
      dataIndex: 'issue_description',
      key: 'issue_description',
      width: 200,
      ellipsis: true,
      render: (text) => text || '-'
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 110,
      render: (text) => <Tag color={statusColorMap[text]}>{text}</Tag>
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 170,
      render: (text) => text ? dayjs(text).format('YYYY-MM-DD HH:mm:ss') : '-'
    },
    {
      title: '最后跟进时间',
      dataIndex: 'last_follow_up_at',
      key: 'last_follow_up_at',
      width: 170,
      render: (_, record) => getLastFollowUpTime(record)
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      fixed: 'right',
      render: (_, record) => (
        <Button
          type="primary"
          size="small"
          icon={<MessageOutlined />}
          onClick={() => handleFollow(record)}
        >
          跟进
        </Button>
      )
    }
  ]

  return (
    <div>
      <Card style={{ marginBottom: 16 }}>
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col xs={24} sm={12} md={8} lg={6}>
              <Form.Item name="status" label="状态">
                <Select allowClear placeholder="请选择状态">
                  {statusOptions.map(item => (
                    <Option key={item} value={item}>{item}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={8} lg={6}>
              <Form.Item name="serial_number" label="序列号">
                <Input placeholder="请输入序列号" allowClear />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={8} lg={6}>
              <Form.Item name="keyword" label="关键字搜索">
                <Input placeholder="姓名/电话/问题描述" allowClear />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={8} lg={6}>
              <Form.Item name="dateRange" label="日期范围">
                <RangePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={8} lg={6} style={{ display: 'flex', alignItems: 'flex-end' }}>
              <Form.Item>
                <Space>
                  <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>
                    查询
                  </Button>
                  <Button icon={<ReloadOutlined />} onClick={handleReset}>
                    重置
                  </Button>
                </Space>
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Card>

      <Card title="问题跟进列表">
        <Table
          loading={loading}
          columns={columns}
          dataSource={dataSource}
          rowKey="id"
          scroll={{ x: 1100 }}
          pagination={{
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条`
          }}
        />
      </Card>

      <Drawer
        title="问题跟进"
        width={720}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        extra={
          <Space>
            <Button onClick={() => setDrawerOpen(false)}>关闭</Button>
          </Space>
        }
        destroyOnClose
      >
        {drawerLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}>
            <Spin tip="加载中..." />
          </div>
        ) : currentRecord ? (
          <div>
            <Descriptions title="保修卡基本信息" bordered column={2} size="small" style={{ marginBottom: 24 }}>
              <Descriptions.Item label="序列号">{currentRecord.serial_number}</Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag color={statusColorMap[currentRecord.status]}>{currentRecord.status}</Tag>
                {currentRecord.is_overdue && <Tag color="red" style={{ marginLeft: 8 }}>已超时</Tag>}
              </Descriptions.Item>
              <Descriptions.Item label="产品型号">
                {currentRecord.product_model_code && `[${currentRecord.product_model_code}] `}
                {currentRecord.product_model_name || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="问题类型">{currentRecord.issue_type_name || '-'}</Descriptions.Item>
              <Descriptions.Item label="用户姓名">{currentRecord.user_name}</Descriptions.Item>
              <Descriptions.Item label="用户电话">{currentRecord.user_phone}</Descriptions.Item>
              <Descriptions.Item label="用户地址" span={2}>{currentRecord.user_address || '-'}</Descriptions.Item>
              <Descriptions.Item label="服务商">{currentRecord.service_provider_name || '-'}</Descriptions.Item>
              <Descriptions.Item label="创建时间">
                {currentRecord.created_at ? dayjs(currentRecord.created_at).format('YYYY-MM-DD HH:mm:ss') : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="问题描述" span={2}>
                {currentRecord.issue_description || '-'}
              </Descriptions.Item>
            </Descriptions>

            <Card title="历史跟进记录" size="small" style={{ marginBottom: 24 }}>
              {followUps.length > 0 ? (
                <Timeline
                  items={followUps.map(item => ({
                    color: item.action_type === '用户反馈' ? 'green' : item.action_type === '沟通记录' ? 'blue' : 'gray',
                    children: (
                      <div>
                        <div style={{ fontWeight: 500 }}>
                          <Tag color={item.action_type === '用户反馈' ? 'green' : item.action_type === '沟通记录' ? 'blue' : 'default'}>
                            {item.action_type}
                          </Tag>
                          <span style={{ color: '#999', fontSize: 12, marginLeft: 8 }}>
                            {item.operator_name || '-'} ({item.operator_role})
                          </span>
                        </div>
                        <div style={{ color: '#666', marginTop: 8, whiteSpace: 'pre-wrap' }}>{item.content}</div>
                        <div style={{ color: '#999', fontSize: 12, marginTop: 4 }}>
                          {item.created_at ? dayjs(item.created_at).format('YYYY-MM-DD HH:mm:ss') : ''}
                        </div>
                      </div>
                    )
                  }))}
                />
              ) : (
                <div style={{ color: '#999', textAlign: 'center', padding: 16 }}>暂无跟进记录</div>
              )}
            </Card>

            <Divider orientation="left">添加跟进</Divider>

            <Card
              size="small"
              style={{ marginBottom: 16 }}
              title={
                <Space>
                  <CommentOutlined />
                  <span>添加用户反馈</span>
                </Space>
              }
            >
              <Form form={feedbackForm} layout="vertical">
                <Form.Item
                  name="content"
                  rules={[{ required: true, message: '请输入反馈内容' }]}
                >
                  <TextArea rows={3} placeholder="请输入用户反馈内容" />
                </Form.Item>
                <Form.Item style={{ marginBottom: 0 }}>
                  <Button
                    type="primary"
                    icon={<CommentOutlined />}
                    loading={feedbackLoading}
                    onClick={handleFeedbackSubmit}
                  >
                    提交反馈
                  </Button>
                </Form.Item>
              </Form>
            </Card>

            <Card
              size="small"
              title={
                <Space>
                  <PhoneOutlined />
                  <span>记录沟通结果</span>
                </Space>
              }
            >
              <Form form={communicationForm} layout="vertical">
                <Form.Item
                  name="content"
                  rules={[{ required: true, message: '请输入沟通内容' }]}
                >
                  <TextArea rows={3} placeholder="请输入沟通结果内容" />
                </Form.Item>
                <Form.Item style={{ marginBottom: 0 }}>
                  <Button
                    type="primary"
                    icon={<PhoneOutlined />}
                    loading={communicationLoading}
                    onClick={handleCommunicationSubmit}
                  >
                    保存沟通记录
                  </Button>
                </Form.Item>
              </Form>
            </Card>
          </div>
        ) : null}
      </Drawer>
    </div>
  )
}

export default FollowUp
