import React, { useEffect, useState } from 'react'
import {
  Form,
  Row,
  Col,
  DatePicker,
  Input,
  Button,
  Table,
  message,
  Space,
  Card
} from 'antd'
import {
  SearchOutlined,
  ReloadOutlined
} from '@ant-design/icons'
import dayjs from 'dayjs'
import api from '../api/index.js'
import useAuthStore from '../store/auth.js'

const { RangePicker } = DatePicker

const OperationLogs = () => {
  const { user } = useAuthStore()
  const [form] = Form.useForm()

  const [loading, setLoading] = useState(false)
  const [dataSource, setDataSource] = useState([])
  const [total, setTotal] = useState(0)
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 20
  })

  const isAdmin = user?.role === 'admin'

  useEffect(() => {
    if (isAdmin) {
      fetchList()
    }
  }, [isAdmin, pagination.current, pagination.pageSize])

  const fetchList = async (extraParams = {}) => {
    if (!isAdmin) return
    setLoading(true)
    try {
      const skip = (pagination.current - 1) * pagination.pageSize
      const limit = pagination.pageSize
      const params = {
        skip,
        limit,
        ...extraParams
      }
      const res = await api.get('/admin/operation-logs', { params })
      if (res.data) {
        if (Array.isArray(res.data)) {
          setDataSource(res.data)
          setTotal(res.data.length)
        } else {
          setDataSource(res.data.items || res.data.list || [])
          setTotal(res.data.total || 0)
        }
      } else {
        setDataSource([])
        setTotal(0)
      }
    } catch (error) {
      console.error('获取操作日志失败:', error)
      message.error('获取操作日志失败')
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = () => {
    const values = form.getFieldsValue()
    const params = {}
    if (values.user_id) params.user_id = values.user_id
    if (values.action) params.action = values.action
    if (values.dateRange && values.dateRange.length === 2) {
      params.start_date = values.dateRange[0].format('YYYY-MM-DD')
      params.end_date = values.dateRange[1].format('YYYY-MM-DD')
    }
    setPagination(prev => ({ ...prev, current: 1 }))
    fetchList(params)
  }

  const handleReset = () => {
    form.resetFields()
    setPagination(prev => ({ ...prev, current: 1 }))
    fetchList()
  }

  const handleTableChange = (page) => {
    setPagination({
      current: page.current,
      pageSize: page.pageSize
    })
  }

  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 80
    },
    {
      title: '操作人',
      dataIndex: 'user_name',
      key: 'user_name',
      width: 120,
      render: (text, record) => text || record.operator_name || record.user_id || '-'
    },
    {
      title: '操作类型',
      dataIndex: 'action',
      key: 'action',
      width: 140,
      render: (text) => text || '-'
    },
    {
      title: '目标类型',
      dataIndex: 'target_type',
      key: 'target_type',
      width: 120,
      render: (text) => text || '-'
    },
    {
      title: '目标ID',
      dataIndex: 'target_id',
      key: 'target_id',
      width: 100,
      render: (text) => text || '-'
    },
    {
      title: '详情',
      dataIndex: 'detail',
      key: 'detail',
      ellipsis: { showTitle: true },
      render: (text) => {
        if (!text) return '-'
        if (typeof text === 'object') return JSON.stringify(text)
        return text
      }
    },
    {
      title: 'IP地址',
      dataIndex: 'ip_address',
      key: 'ip_address',
      width: 140,
      render: (text, record) => text || record.ip || '-'
    },
    {
      title: '操作时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 170,
      render: (text) => text ? dayjs(text).format('YYYY-MM-DD HH:mm:ss') : '-'
    }
  ]

  if (!isAdmin) {
    return (
      <Card>
        <div style={{ color: '#999', textAlign: 'center', padding: 40 }}>
          抱歉，您无权访问此页面
        </div>
      </Card>
    )
  }

  return (
    <div>
      <Card style={{ marginBottom: 16 }}>
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col xs={24} sm={12} md={8} lg={6}>
              <Form.Item name="user_id" label="操作人">
                <Input placeholder="请输入操作人" allowClear />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={8} lg={6}>
              <Form.Item name="action" label="操作类型">
                <Input placeholder="请输入操作类型关键字" allowClear />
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

      <Card title="操作日志列表">
        <Table
          loading={loading}
          columns={columns}
          dataSource={dataSource}
          rowKey="id"
          scroll={{ x: 1100 }}
          pagination={{
            current: pagination.current,
            pageSize: 20,
            total: total,
            showSizeChanger: false,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条`
          }}
          onChange={handleTableChange}
        />
      </Card>
    </div>
  )
}

export default OperationLogs
