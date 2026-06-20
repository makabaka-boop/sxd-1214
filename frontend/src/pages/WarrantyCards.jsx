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
  Modal,
  Drawer,
  Descriptions,
  Timeline,
  message,
  Popconfirm,
  Space,
  Spin,
  Card
} from 'antd'
import {
  PlusOutlined,
  SearchOutlined,
  ReloadOutlined,
  EyeOutlined,
  TeamOutlined,
  CheckCircleOutlined,
  StopOutlined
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

const WarrantyCards = () => {
  const { user } = useAuthStore()
  const [form] = Form.useForm()
  const [createForm] = Form.useForm()
  const [assignForm] = Form.useForm()

  const [loading, setLoading] = useState(false)
  const [dataSource, setDataSource] = useState([])
  const [productModels, setProductModels] = useState([])
  const [serviceProviders, setServiceProviders] = useState([])
  const [issueTypes, setIssueTypes] = useState([])

  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [createLoading, setCreateLoading] = useState(false)
  const [assignModalOpen, setAssignModalOpen] = useState(false)
  const [assignLoading, setAssignLoading] = useState(false)
  const [currentRecord, setCurrentRecord] = useState(null)

  const [detailDrawerOpen, setDetailDrawerOpen] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [cardDetail, setCardDetail] = useState(null)
  const [followUps, setFollowUps] = useState([])
  const [serviceResult, setServiceResult] = useState(null)

  const canCreate = user?.role === 'admin' || user?.role === 'customer_service'

  useEffect(() => {
    fetchFilterOptions()
    fetchList()
  }, [])

  const fetchFilterOptions = async () => {
    try {
      const [modelsRes, providersRes, issuesRes] = await Promise.all([
        api.get('/admin/product-models'),
        api.get('/admin/service-providers', { params: { active_only: true } }),
        api.get('/admin/issue-types')
      ])
      setProductModels(modelsRes.data || [])
      setServiceProviders(providersRes.data || [])
      setIssueTypes(issuesRes.data || [])
    } catch (error) {
      console.error('获取筛选数据失败:', error)
    }
  }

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
    if (values.product_model_id) params.product_model_id = values.product_model_id
    if (values.service_provider_id) params.service_provider_id = values.service_provider_id
    if (values.status) params.status = values.status
    if (values.issue_type_id) params.issue_type_id = values.issue_type_id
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

  const handleCreate = () => {
    createForm.resetFields()
    setCreateModalOpen(true)
  }

  const handleCreateSubmit = async () => {
    try {
      const values = await createForm.validateFields()
      setCreateLoading(true)
      const payload = {
        ...values,
        purchase_date: values.purchase_date ? values.purchase_date.format('YYYY-MM-DD') : undefined,
        warranty_expiry: values.warranty_expiry ? values.warranty_expiry.format('YYYY-MM-DD') : undefined
      }
      await api.post('/cs/warranty-cards', payload)
      message.success('创建成功')
      setCreateModalOpen(false)
      fetchList()
    } catch (error) {
      if (error.errorFields) return
      console.error('创建保修卡失败:', error)
    } finally {
      setCreateLoading(false)
    }
  }

  const handleAssign = (record) => {
    setCurrentRecord(record)
    assignForm.resetFields()
    setAssignModalOpen(true)
  }

  const handleAssignSubmit = async () => {
    try {
      const values = await assignForm.validateFields()
      setAssignLoading(true)
      await api.post(`/cs/warranty-cards/${currentRecord.id}/assign`, values)
      message.success('分派成功')
      setAssignModalOpen(false)
      fetchList()
    } catch (error) {
      if (error.errorFields) return
      console.error('分派失败:', error)
    } finally {
      setAssignLoading(false)
    }
  }

  const handleDetail = async (record) => {
    setCurrentRecord(record)
    setDetailDrawerOpen(true)
    setDetailLoading(true)
    try {
      const [detailRes, followRes, resultRes] = await Promise.all([
        api.get(`/cs/warranty-cards/${record.id}`),
        api.get(`/cs/warranty-cards/${record.id}/follow-ups`),
        api.get(`/cs/warranty-cards/${record.id}/service-result`)
      ])
      setCardDetail(detailRes.data)
      setFollowUps(followRes.data || [])
      setServiceResult(resultRes.data || null)
    } catch (error) {
      console.error('获取详情失败:', error)
    } finally {
      setDetailLoading(false)
    }
  }

  const handleConfirm = async (record) => {
    try {
      await api.post(`/cs/warranty-cards/${record.id}/confirm`, { confirmed: true })
      message.success('确认完成成功')
      fetchList()
    } catch (error) {
      console.error('确认完成失败:', error)
    }
  }

  const handleClose = async (record) => {
    try {
      await api.post(`/cs/warranty-cards/${record.id}/close`)
      message.success('关闭成功')
      fetchList()
    } catch (error) {
      console.error('关闭失败:', error)
    }
  }

  const columns = [
    {
      title: '序列号',
      dataIndex: 'serial_number',
      key: 'serial_number',
      width: 140
    },
    {
      title: '产品型号',
      dataIndex: 'product_model_name',
      key: 'product_model_name',
      width: 160,
      render: (text, record) => (
        <span>
          {record.product_model_code && <span style={{ color: '#999' }}>[{record.product_model_code}]</span>}
          {text || '-'}
        </span>
      )
    },
    {
      title: '用户姓名',
      dataIndex: 'user_name',
      key: 'user_name',
      width: 100
    },
    {
      title: '用户电话',
      dataIndex: 'user_phone',
      key: 'user_phone',
      width: 130
    },
    {
      title: '问题类型',
      dataIndex: 'issue_type_name',
      key: 'issue_type_name',
      width: 120
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 110,
      render: (text) => <Tag color={statusColorMap[text]}>{text}</Tag>
    },
    {
      title: '服务商',
      dataIndex: 'service_provider_name',
      key: 'service_provider_name',
      width: 140,
      render: (text) => text || '-'
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 170,
      render: (text) => text ? dayjs(text).format('YYYY-MM-DD HH:mm:ss') : '-'
    },
    {
      title: '是否超时',
      dataIndex: 'is_overdue',
      key: 'is_overdue',
      width: 90,
      render: (text) => text ? <Tag color="red">已超时</Tag> : <Tag color="green">正常</Tag>
    },
    {
      title: '操作',
      key: 'action',
      width: 220,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => handleDetail(record)}>
            详情
          </Button>
          {record.status === '待分派' && canCreate && (
            <Button type="link" size="small" icon={<TeamOutlined />} onClick={() => handleAssign(record)}>
              分派
            </Button>
          )}
          {record.status === '待用户确认' && canCreate && (
            <Popconfirm
              title="确认该保修卡已完成？"
              onConfirm={() => handleConfirm(record)}
              okText="确认"
              cancelText="取消"
            >
              <Button type="link" size="small" icon={<CheckCircleOutlined />} style={{ color: '#52c41a' }}>
                确认完成
              </Button>
            </Popconfirm>
          )}
          {canCreate && record.status !== '已完成' && record.status !== '已关闭' && (
            <Popconfirm
              title="确定关闭该保修卡？"
              onConfirm={() => handleClose(record)}
              okText="确认"
              cancelText="取消"
            >
              <Button type="link" size="small" icon={<StopOutlined />} danger>
                关闭
              </Button>
            </Popconfirm>
          )}
        </Space>
      )
    }
  ]

  return (
    <div>
      <Card style={{ marginBottom: 16 }}>
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col xs={24} sm={12} md={8} lg={6}>
              <Form.Item name="product_model_id" label="产品型号">
                <Select allowClear placeholder="请选择型号">
                  {productModels.map(item => (
                    <Option key={item.id} value={item.id}>
                      [{item.model_code}] {item.model_name}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={8} lg={6}>
              <Form.Item name="service_provider_id" label="服务商">
                <Select allowClear placeholder="请选择服务商">
                  {serviceProviders.map(item => (
                    <Option key={item.id} value={item.id}>{item.provider_name}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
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
              <Form.Item name="issue_type_id" label="问题类型">
                <Select allowClear placeholder="请选择问题类型">
                  {issueTypes.map(item => (
                    <Option key={item.id} value={item.id}>{item.issue_name}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={8} lg={6}>
              <Form.Item name="dateRange" label="创建时间">
                <RangePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={8} lg={6}>
              <Form.Item name="serial_number" label="序列号">
                <Input placeholder="请输入序列号" allowClear />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={8} lg={6}>
              <Form.Item name="keyword" label="关键字">
                <Input placeholder="姓名/电话/问题描述" allowClear />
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

      <Card
        title="保修卡列表"
        extra={canCreate && (
          <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>
            新建保修卡
          </Button>
        )}
      >
        <Table
          loading={loading}
          columns={columns}
          dataSource={dataSource}
          rowKey="id"
          scroll={{ x: 1300 }}
          pagination={{
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条`
          }}
        />
      </Card>

      <Modal
        title="新建保修卡"
        open={createModalOpen}
        onOk={handleCreateSubmit}
        onCancel={() => setCreateModalOpen(false)}
        confirmLoading={createLoading}
        width={700}
        destroyOnClose
      >
        <Form form={createForm} layout="vertical">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="serial_number"
                label="序列号"
                rules={[{ required: true, message: '请输入序列号' }]}
              >
                <Input placeholder="请输入序列号" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="product_model_id"
                label="产品型号"
                rules={[{ required: true, message: '请选择产品型号' }]}
              >
                <Select placeholder="请选择产品型号">
                  {productModels.map(item => (
                    <Option key={item.id} value={item.id}>
                      [{item.model_code}] {item.model_name}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="user_name"
                label="用户姓名"
                rules={[{ required: true, message: '请输入用户姓名' }]}
              >
                <Input placeholder="请输入用户姓名" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="user_phone"
                label="用户电话"
                rules={[{ required: true, message: '请输入用户电话' }]}
              >
                <Input placeholder="请输入用户电话" />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item name="user_address" label="用户地址">
                <Input placeholder="请输入用户地址" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="purchase_date" label="购买日期">
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="warranty_expiry" label="保修到期">
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="issue_type_id"
                label="问题类型"
                rules={[{ required: true, message: '请选择问题类型' }]}
              >
                <Select placeholder="请选择问题类型">
                  {issueTypes.map(item => (
                    <Option key={item.id} value={item.id}>{item.issue_name}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item name="issue_description" label="问题描述">
                <TextArea rows={4} placeholder="请输入问题描述" />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      <Modal
        title="分派服务商"
        open={assignModalOpen}
        onOk={handleAssignSubmit}
        onCancel={() => setAssignModalOpen(false)}
        confirmLoading={assignLoading}
        destroyOnClose
      >
        <Form form={assignForm} layout="vertical">
          <Form.Item
            name="service_provider_id"
            label="选择服务商"
            rules={[{ required: true, message: '请选择服务商' }]}
          >
            <Select placeholder="请选择服务商">
              {serviceProviders.map(item => (
                <Option key={item.id} value={item.id}>
                  {item.provider_name} - {item.region || ''}
                </Option>
              ))}
            </Select>
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title="保修卡详情"
        width={720}
        open={detailDrawerOpen}
        onClose={() => setDetailDrawerOpen(false)}
        extra={
          <Space>
            <Button onClick={() => setDetailDrawerOpen(false)}>关闭</Button>
          </Space>
        }
      >
        {detailLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}>
            <Spin tip="加载中..." />
          </div>
        ) : cardDetail ? (
          <div>
            <Descriptions title="基本信息" bordered column={2} size="small" style={{ marginBottom: 24 }}>
              <Descriptions.Item label="序列号">{cardDetail.serial_number}</Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag color={statusColorMap[cardDetail.status]}>{cardDetail.status}</Tag>
                {cardDetail.is_overdue && <Tag color="red" style={{ marginLeft: 8 }}>已超时</Tag>}
              </Descriptions.Item>
              <Descriptions.Item label="产品型号">
                {cardDetail.product_model_code && `[${cardDetail.product_model_code}] `}
                {cardDetail.product_model_name || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="问题类型">{cardDetail.issue_type_name || '-'}</Descriptions.Item>
              <Descriptions.Item label="用户姓名">{cardDetail.user_name}</Descriptions.Item>
              <Descriptions.Item label="用户电话">{cardDetail.user_phone}</Descriptions.Item>
              <Descriptions.Item label="用户地址" span={2}>{cardDetail.user_address || '-'}</Descriptions.Item>
              <Descriptions.Item label="购买日期">
                {cardDetail.purchase_date ? dayjs(cardDetail.purchase_date).format('YYYY-MM-DD') : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="保修到期">
                {cardDetail.warranty_expiry ? dayjs(cardDetail.warranty_expiry).format('YYYY-MM-DD') : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="服务商">{cardDetail.service_provider_name || '-'}</Descriptions.Item>
              <Descriptions.Item label="处理截止">
                {cardDetail.due_at ? dayjs(cardDetail.due_at).format('YYYY-MM-DD HH:mm:ss') : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="创建时间" span={2}>
                {cardDetail.created_at ? dayjs(cardDetail.created_at).format('YYYY-MM-DD HH:mm:ss') : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="问题描述" span={2}>
                {cardDetail.issue_description || '-'}
              </Descriptions.Item>
            </Descriptions>

            {serviceResult && (
              <Card title="服务结果详情" size="small" style={{ marginBottom: 24 }}>
                <Descriptions bordered column={1} size="small">
                  <Descriptions.Item label="服务商">{serviceResult.service_provider_name || '-'}</Descriptions.Item>
                  <Descriptions.Item label="检测结果">{serviceResult.detection_result || '-'}</Descriptions.Item>
                  <Descriptions.Item label="处理措施">{serviceResult.handling_action || '-'}</Descriptions.Item>
                  <Descriptions.Item label="消耗配件">{serviceResult.parts_consumed || '-'}</Descriptions.Item>
                  <Descriptions.Item label="完成备注">{serviceResult.completion_note || '-'}</Descriptions.Item>
                  <Descriptions.Item label="完成时间">
                    {serviceResult.completed_at ? dayjs(serviceResult.completed_at).format('YYYY-MM-DD HH:mm:ss') : '-'}
                  </Descriptions.Item>
                  <Descriptions.Item label="用户确认">
                    {serviceResult.user_confirmed ? (
                      <Tag color="green">已确认</Tag>
                    ) : (
                      <Tag color="orange">待确认</Tag>
                    )}
                    {serviceResult.user_confirm_at && (
                      <span style={{ marginLeft: 8 }}>
                        ({dayjs(serviceResult.user_confirm_at).format('YYYY-MM-DD HH:mm:ss')})
                      </span>
                    )}
                  </Descriptions.Item>
                </Descriptions>
              </Card>
            )}

            <Card title="跟进记录" size="small">
              {followUps.length > 0 ? (
                <Timeline
                  items={followUps.map(item => ({
                    color: 'blue',
                    children: (
                      <div>
                        <div style={{ fontWeight: 500 }}>
                          {item.action_type}
                          <span style={{ color: '#999', fontSize: 12, marginLeft: 8 }}>
                            {item.operator_name || '-'} ({item.operator_role})
                          </span>
                        </div>
                        <div style={{ color: '#666', marginTop: 4 }}>{item.content}</div>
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
          </div>
        ) : null}
      </Drawer>
    </div>
  )
}

export default WarrantyCards
