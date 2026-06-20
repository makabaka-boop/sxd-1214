import React, { useEffect, useState } from 'react'
import {
  Form,
  Row,
  Col,
  Select,
  Input,
  Button,
  Table,
  Tag,
  Modal,
  Descriptions,
  message,
  Space,
  Card
} from 'antd'
import {
  SearchOutlined,
  ReloadOutlined,
  ToolOutlined
} from '@ant-design/icons'
import dayjs from 'dayjs'
import api from '../api/index.js'
import useAuthStore from '../store/auth.js'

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

const ProviderHandle = () => {
  const { user } = useAuthStore()
  const [form] = Form.useForm()
  const [handleForm] = Form.useForm()

  const [loading, setLoading] = useState(false)
  const [dataSource, setDataSource] = useState([])

  const [handleModalOpen, setHandleModalOpen] = useState(false)
  const [handleLoading, setHandleLoading] = useState(false)
  const [currentRecord, setCurrentRecord] = useState(null)
  const [cardDetail, setCardDetail] = useState(null)

  useEffect(() => {
    fetchList()
  }, [])

  const fetchList = async (params = {}) => {
    setLoading(true)
    try {
      const res = await api.get('/provider/my-cards', { params })
      setDataSource(res.data || [])
    } catch (error) {
      console.error('获取我的工单失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = () => {
    const values = form.getFieldsValue()
    const params = {}
    if (values.status) params.status = values.status
    if (values.keyword) params.keyword = values.keyword
    fetchList(params)
  }

  const handleReset = () => {
    form.resetFields()
    fetchList()
  }

  const handleProcess = async (record) => {
    setCurrentRecord(record)
    handleForm.resetFields()
    setHandleModalOpen(true)
    try {
      const res = await api.get(`/cs/warranty-cards/${record.id}`)
      setCardDetail(res.data)
    } catch (error) {
      console.error('获取工单详情失败:', error)
    }
  }

  const handleSubmit = async () => {
    try {
      const values = await handleForm.validateFields()
      setHandleLoading(true)
      await api.post('/provider/submit-result', {
        warranty_card_id: currentRecord.id,
        detection_result: values.detection_result,
        handling_action: values.handling_action,
        parts_consumed: values.parts_consumed,
        completion_note: values.completion_note
      })
      message.success('服务结果提交成功')
      setHandleModalOpen(false)
      fetchList()
    } catch (error) {
      if (error.errorFields) return
      console.error('提交服务结果失败:', error)
    } finally {
      setHandleLoading(false)
    }
  }

  const canHandle = (record) => {
    return record.status === '处理中'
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
      title: '用户信息',
      key: 'user_info',
      width: 200,
      render: (_, record) => (
        <div>
          <div>{record.user_name || '-'}</div>
          <div style={{ color: '#666', fontSize: 12 }}>{record.user_phone || '-'}</div>
        </div>
      )
    },
    {
      title: '问题类型',
      dataIndex: 'issue_type_name',
      key: 'issue_type_name',
      width: 120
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
      title: '分派时间',
      dataIndex: 'assigned_at',
      key: 'assigned_at',
      width: 170,
      render: (text) => text ? dayjs(text).format('YYYY-MM-DD HH:mm:ss') : '-'
    },
    {
      title: '截止时间',
      dataIndex: 'due_at',
      key: 'due_at',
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
      width: 100,
      fixed: 'right',
      render: (_, record) => (
        <Button
          type="primary"
          size="small"
          icon={<ToolOutlined />}
          disabled={!canHandle(record)}
          onClick={() => handleProcess(record)}
        >
          处理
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
              <Form.Item name="keyword" label="关键字搜索">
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

      <Card title="我的工单列表">
        <Table
          loading={loading}
          columns={columns}
          dataSource={dataSource}
          rowKey="id"
          scroll={{ x: 1400 }}
          pagination={{
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条`
          }}
        />
      </Card>

      <Modal
        title="处理工单"
        open={handleModalOpen}
        onOk={handleSubmit}
        onCancel={() => setHandleModalOpen(false)}
        confirmLoading={handleLoading}
        width={700}
        destroyOnClose
        okText="提交"
      >
        {cardDetail && (
          <div>
            <Descriptions title="工单基本信息" bordered column={2} size="small" style={{ marginBottom: 24 }}>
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
              <Descriptions.Item label="分派时间">
                {cardDetail.assigned_at ? dayjs(cardDetail.assigned_at).format('YYYY-MM-DD HH:mm:ss') : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="截止时间">
                {cardDetail.due_at ? dayjs(cardDetail.due_at).format('YYYY-MM-DD HH:mm:ss') : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="问题描述" span={2}>
                {cardDetail.issue_description || '-'}
              </Descriptions.Item>
            </Descriptions>

            <Form form={handleForm} layout="vertical">
              <Form.Item
                name="detection_result"
                label="检测结果"
                rules={[{ required: true, message: '请输入检测结果' }]}
              >
                <TextArea rows={3} placeholder="请输入检测结果" />
              </Form.Item>
              <Form.Item
                name="handling_action"
                label="处理动作"
                rules={[{ required: true, message: '请输入处理动作' }]}
              >
                <TextArea rows={3} placeholder="请输入处理动作" />
              </Form.Item>
              <Form.Item
                name="parts_consumed"
                label="配件消耗"
              >
                <TextArea rows={2} placeholder="请输入配件消耗（选填）" />
              </Form.Item>
              <Form.Item
                name="completion_note"
                label="完成说明"
              >
                <TextArea rows={2} placeholder="请输入完成说明（选填）" />
              </Form.Item>
            </Form>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default ProviderHandle
