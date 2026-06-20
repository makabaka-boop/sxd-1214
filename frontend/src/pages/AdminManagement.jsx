import React, { useEffect, useState } from 'react'
import {
  Tabs,
  Form,
  Row,
  Col,
  Select,
  Input,
  InputNumber,
  Switch,
  Button,
  Table,
  Tag,
  Modal,
  message,
  Popconfirm,
  Space,
  Card,
  Result
} from 'antd'
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined
} from '@ant-design/icons'
import dayjs from 'dayjs'
import api from '../api/index.js'
import useAuthStore from '../store/auth.js'

const { Option } = Select
const { TextArea } = Input

const roleOptions = [
  { value: 'admin', label: '管理员' },
  { value: 'customer_service', label: '客服' },
  { value: 'service_provider', label: '服务商' }
]

const AdminManagement = () => {
  const { user } = useAuthStore()

  const [productModels, setProductModels] = useState([])
  const [warrantyRules, setWarrantyRules] = useState([])
  const [serviceProviders, setServiceProviders] = useState([])
  const [issueTypes, setIssueTypes] = useState([])
  const [users, setUsers] = useState([])

  const [productModelLoading, setProductModelLoading] = useState(false)
  const [warrantyRuleLoading, setWarrantyRuleLoading] = useState(false)
  const [serviceProviderLoading, setServiceProviderLoading] = useState(false)
  const [issueTypeLoading, setIssueTypeLoading] = useState(false)
  const [userLoading, setUserLoading] = useState(false)

  const [productModelForm] = Form.useForm()
  const [warrantyRuleForm] = Form.useForm()
  const [serviceProviderForm] = Form.useForm()
  const [issueTypeForm] = Form.useForm()
  const [userForm] = Form.useForm()

  const [productModelModalOpen, setProductModelModalOpen] = useState(false)
  const [warrantyRuleModalOpen, setWarrantyRuleModalOpen] = useState(false)
  const [serviceProviderModalOpen, setServiceProviderModalOpen] = useState(false)
  const [issueTypeModalOpen, setIssueTypeModalOpen] = useState(false)
  const [userModalOpen, setUserModalOpen] = useState(false)

  const [productModelModalLoading, setProductModelModalLoading] = useState(false)
  const [warrantyRuleModalLoading, setWarrantyRuleModalLoading] = useState(false)
  const [serviceProviderModalLoading, setServiceProviderModalLoading] = useState(false)
  const [issueTypeModalLoading, setIssueTypeModalLoading] = useState(false)
  const [userModalLoading, setUserModalLoading] = useState(false)

  const [editingProductModel, setEditingProductModel] = useState(null)
  const [editingWarrantyRule, setEditingWarrantyRule] = useState(null)
  const [editingServiceProvider, setEditingServiceProvider] = useState(null)
  const [editingIssueType, setEditingIssueType] = useState(null)
  const [editingUser, setEditingUser] = useState(null)

  const isAdmin = user?.role === 'admin'

  useEffect(() => {
    if (isAdmin) {
      fetchProductModels()
      fetchWarrantyRules()
      fetchServiceProviders()
      fetchIssueTypes()
      fetchUsers()
    }
  }, [isAdmin])

  const fetchProductModels = async () => {
    setProductModelLoading(true)
    try {
      const res = await api.get('/admin/product-models')
      setProductModels(res.data || [])
    } catch (error) {
      console.error('获取产品型号失败:', error)
    } finally {
      setProductModelLoading(false)
    }
  }

  const fetchWarrantyRules = async () => {
    setWarrantyRuleLoading(true)
    try {
      const res = await api.get('/admin/warranty-rules')
      setWarrantyRules(res.data || [])
    } catch (error) {
      console.error('获取保修规则失败:', error)
    } finally {
      setWarrantyRuleLoading(false)
    }
  }

  const fetchServiceProviders = async () => {
    setServiceProviderLoading(true)
    try {
      const res = await api.get('/admin/service-providers')
      setServiceProviders(res.data || [])
    } catch (error) {
      console.error('获取服务网点失败:', error)
    } finally {
      setServiceProviderLoading(false)
    }
  }

  const fetchIssueTypes = async () => {
    setIssueTypeLoading(true)
    try {
      const res = await api.get('/admin/issue-types')
      setIssueTypes(res.data || [])
    } catch (error) {
      console.error('获取问题类型失败:', error)
    } finally {
      setIssueTypeLoading(false)
    }
  }

  const fetchUsers = async () => {
    setUserLoading(true)
    try {
      const res = await api.get('/admin/users')
      setUsers(res.data || [])
    } catch (error) {
      console.error('获取用户列表失败:', error)
    } finally {
      setUserLoading(false)
    }
  }

  const handleAddProductModel = () => {
    setEditingProductModel(null)
    productModelForm.resetFields()
    setProductModelModalOpen(true)
  }

  const handleEditProductModel = (record) => {
    setEditingProductModel(record)
    productModelForm.setFieldsValue({
      model_code: record.model_code,
      model_name: record.model_name,
      category: record.category,
      warranty_months: record.warranty_months,
      description: record.description
    })
    setProductModelModalOpen(true)
  }

  const handleProductModelSubmit = async () => {
    try {
      const values = await productModelForm.validateFields()
      setProductModelModalLoading(true)
      if (editingProductModel) {
        await api.put(`/admin/product-models/${editingProductModel.id}`, values)
        message.success('编辑成功')
      } else {
        await api.post('/admin/product-models', values)
        message.success('新增成功')
      }
      setProductModelModalOpen(false)
      fetchProductModels()
    } catch (error) {
      if (error.errorFields) return
      console.error('提交产品型号失败:', error)
    } finally {
      setProductModelModalLoading(false)
    }
  }

  const handleDeleteProductModel = async (id) => {
    try {
      await api.delete(`/admin/product-models/${id}`)
      message.success('删除成功')
      fetchProductModels()
    } catch (error) {
      console.error('删除产品型号失败:', error)
    }
  }

  const handleAddWarrantyRule = () => {
    setEditingWarrantyRule(null)
    warrantyRuleForm.resetFields()
    warrantyRuleForm.setFieldsValue({ is_active: true })
    setWarrantyRuleModalOpen(true)
  }

  const handleEditWarrantyRule = (record) => {
    setEditingWarrantyRule(record)
    warrantyRuleForm.setFieldsValue({
      rule_name: record.rule_name,
      product_model_id: record.product_model_id,
      warranty_months: record.warranty_months,
      conditions: record.conditions,
      is_active: record.is_active
    })
    setWarrantyRuleModalOpen(true)
  }

  const handleWarrantyRuleSubmit = async () => {
    try {
      const values = await warrantyRuleForm.validateFields()
      setWarrantyRuleModalLoading(true)
      if (editingWarrantyRule) {
        await api.put(`/admin/warranty-rules/${editingWarrantyRule.id}`, values)
        message.success('编辑成功')
      } else {
        await api.post('/admin/warranty-rules', values)
        message.success('新增成功')
      }
      setWarrantyRuleModalOpen(false)
      fetchWarrantyRules()
    } catch (error) {
      if (error.errorFields) return
      console.error('提交保修规则失败:', error)
    } finally {
      setWarrantyRuleModalLoading(false)
    }
  }

  const handleDeleteWarrantyRule = async (id) => {
    try {
      await api.delete(`/admin/warranty-rules/${id}`)
      message.success('删除成功')
      fetchWarrantyRules()
    } catch (error) {
      console.error('删除保修规则失败:', error)
    }
  }

  const handleAddServiceProvider = () => {
    setEditingServiceProvider(null)
    serviceProviderForm.resetFields()
    serviceProviderForm.setFieldsValue({ is_active: true })
    setServiceProviderModalOpen(true)
  }

  const handleEditServiceProvider = (record) => {
    setEditingServiceProvider(record)
    serviceProviderForm.setFieldsValue({
      provider_name: record.provider_name,
      contact_person: record.contact_person,
      phone: record.phone,
      address: record.address,
      region: record.region,
      is_active: record.is_active
    })
    setServiceProviderModalOpen(true)
  }

  const handleServiceProviderSubmit = async () => {
    try {
      const values = await serviceProviderForm.validateFields()
      setServiceProviderModalLoading(true)
      if (editingServiceProvider) {
        await api.put(`/admin/service-providers/${editingServiceProvider.id}`, values)
        message.success('编辑成功')
      } else {
        await api.post('/admin/service-providers', values)
        message.success('新增成功')
      }
      setServiceProviderModalOpen(false)
      fetchServiceProviders()
    } catch (error) {
      if (error.errorFields) return
      console.error('提交服务网点失败:', error)
    } finally {
      setServiceProviderModalLoading(false)
    }
  }

  const handleDeleteServiceProvider = async (id) => {
    try {
      await api.delete(`/admin/service-providers/${id}`)
      message.success('删除成功')
      fetchServiceProviders()
    } catch (error) {
      console.error('删除服务网点失败:', error)
    }
  }

  const handleAddIssueType = () => {
    setEditingIssueType(null)
    issueTypeForm.resetFields()
    setIssueTypeModalOpen(true)
  }

  const handleEditIssueType = (record) => {
    setEditingIssueType(record)
    issueTypeForm.setFieldsValue({
      issue_name: record.issue_name,
      issue_code: record.issue_code,
      handling_hours: record.handling_hours,
      description: record.description
    })
    setIssueTypeModalOpen(true)
  }

  const handleIssueTypeSubmit = async () => {
    try {
      const values = await issueTypeForm.validateFields()
      setIssueTypeModalLoading(true)
      if (editingIssueType) {
        await api.put(`/admin/issue-types/${editingIssueType.id}`, values)
        message.success('编辑成功')
      } else {
        await api.post('/admin/issue-types', values)
        message.success('新增成功')
      }
      setIssueTypeModalOpen(false)
      fetchIssueTypes()
    } catch (error) {
      if (error.errorFields) return
      console.error('提交问题类型失败:', error)
    } finally {
      setIssueTypeModalLoading(false)
    }
  }

  const handleDeleteIssueType = async (id) => {
    try {
      await api.delete(`/admin/issue-types/${id}`)
      message.success('删除成功')
      fetchIssueTypes()
    } catch (error) {
      console.error('删除问题类型失败:', error)
    }
  }

  const handleAddUser = () => {
    setEditingUser(null)
    userForm.resetFields()
    setUserModalOpen(true)
  }

  const handleEditUser = (record) => {
    setEditingUser(record)
    userForm.setFieldsValue({
      username: record.username,
      full_name: record.full_name,
      role: record.role
    })
    setUserModalOpen(true)
  }

  const handleUserSubmit = async () => {
    try {
      const values = await userForm.validateFields()
      setUserModalLoading(true)
      if (editingUser) {
        const payload = {
          full_name: values.full_name,
          role: values.role
        }
        if (values.password) {
          payload.password = values.password
        }
        await api.put(`/admin/users/${editingUser.id}`, payload)
        message.success('编辑成功')
      } else {
        await api.post('/admin/users', values)
        message.success('新增成功')
      }
      setUserModalOpen(false)
      fetchUsers()
    } catch (error) {
      if (error.errorFields) return
      console.error('提交用户失败:', error)
    } finally {
      setUserModalLoading(false)
    }
  }

  const handleDeleteUser = async (id) => {
    try {
      await api.delete(`/admin/users/${id}`)
      message.success('删除成功')
      fetchUsers()
    } catch (error) {
      console.error('删除用户失败:', error)
    }
  }

  const getProductModelName = (id) => {
    const model = productModels.find(m => m.id === id)
    return model ? `[${model.model_code}] ${model.model_name}` : '-'
  }

  const getRoleLabel = (role) => {
    const opt = roleOptions.find(o => o.value === role)
    return opt ? opt.label : role
  }

  const getRoleColor = (role) => {
    const map = { admin: 'red', customer_service: 'blue', service_provider: 'green' }
    return map[role] || 'default'
  }

  const productModelColumns = [
    { title: '型号编码', dataIndex: 'model_code', key: 'model_code', width: 140 },
    { title: '型号名称', dataIndex: 'model_name', key: 'model_name', width: 160 },
    { title: '分类', dataIndex: 'category', key: 'category', width: 120 },
    { title: '保修月数', dataIndex: 'warranty_months', key: 'warranty_months', width: 100 },
    { title: '描述', dataIndex: 'description', key: 'description', ellipsis: true },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 170,
      render: (text) => text ? dayjs(text).format('YYYY-MM-DD HH:mm:ss') : '-'
    },
    {
      title: '操作',
      key: 'action',
      width: 140,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleEditProductModel(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定删除该型号？"
            onConfirm={() => handleDeleteProductModel(record.id)}
            okText="确认"
            cancelText="取消"
          >
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ]

  const warrantyRuleColumns = [
    { title: '规则名称', dataIndex: 'rule_name', key: 'rule_name', width: 160 },
    {
      title: '适用型号',
      dataIndex: 'product_model_id',
      key: 'product_model_id',
      width: 200,
      render: (id) => getProductModelName(id)
    },
    { title: '保修月数', dataIndex: 'warranty_months', key: 'warranty_months', width: 100 },
    { title: '条件说明', dataIndex: 'conditions', key: 'conditions', ellipsis: true },
    {
      title: '是否启用',
      dataIndex: 'is_active',
      key: 'is_active',
      width: 100,
      render: (text) => text ? <Tag color="green">启用</Tag> : <Tag color="default">停用</Tag>
    },
    {
      title: '操作',
      key: 'action',
      width: 140,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleEditWarrantyRule(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定删除该规则？"
            onConfirm={() => handleDeleteWarrantyRule(record.id)}
            okText="确认"
            cancelText="取消"
          >
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ]

  const serviceProviderColumns = [
    { title: '网点名称', dataIndex: 'provider_name', key: 'provider_name', width: 180 },
    { title: '联系人', dataIndex: 'contact_person', key: 'contact_person', width: 100 },
    { title: '电话', dataIndex: 'phone', key: 'phone', width: 130 },
    { title: '地址', dataIndex: 'address', key: 'address', ellipsis: true },
    { title: '区域', dataIndex: 'region', key: 'region', width: 120 },
    { title: '评分', dataIndex: 'rating', key: 'rating', width: 80, render: (text) => text || '-' },
    {
      title: '状态',
      dataIndex: 'is_active',
      key: 'is_active',
      width: 100,
      render: (text) => text ? <Tag color="green">启用</Tag> : <Tag color="default">停用</Tag>
    },
    {
      title: '操作',
      key: 'action',
      width: 140,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleEditServiceProvider(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定删除该网点？"
            onConfirm={() => handleDeleteServiceProvider(record.id)}
            okText="确认"
            cancelText="取消"
          >
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ]

  const issueTypeColumns = [
    { title: '问题名称', dataIndex: 'issue_name', key: 'issue_name', width: 160 },
    { title: '问题编码', dataIndex: 'issue_code', key: 'issue_code', width: 140 },
    { title: '处理时限(小时)', dataIndex: 'handling_hours', key: 'handling_hours', width: 130 },
    { title: '描述', dataIndex: 'description', key: 'description', ellipsis: true },
    {
      title: '操作',
      key: 'action',
      width: 140,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleEditIssueType(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定删除该问题类型？"
            onConfirm={() => handleDeleteIssueType(record.id)}
            okText="确认"
            cancelText="取消"
          >
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ]

  const userColumns = [
    { title: '用户名', dataIndex: 'username', key: 'username', width: 140 },
    { title: '姓名', dataIndex: 'full_name', key: 'full_name', width: 120 },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      width: 120,
      render: (text) => <Tag color={getRoleColor(text)}>{getRoleLabel(text)}</Tag>
    },
    {
      title: '状态',
      dataIndex: 'is_active',
      key: 'is_active',
      width: 100,
      render: (text) => text !== false ? <Tag color="green">正常</Tag> : <Tag color="default">禁用</Tag>
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 170,
      render: (text) => text ? dayjs(text).format('YYYY-MM-DD HH:mm:ss') : '-'
    },
    {
      title: '操作',
      key: 'action',
      width: 140,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleEditUser(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定删除该用户？"
            onConfirm={() => handleDeleteUser(record.id)}
            okText="确认"
            cancelText="取消"
          >
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ]

  if (!isAdmin) {
    return (
      <Result
        status="403"
        title="403"
        subTitle="抱歉，您无权访问此页面"
      />
    )
  }

  const tabItems = [
    {
      key: 'product-models',
      label: '产品型号管理',
      children: (
        <Card
          extra={
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAddProductModel}>
              新增型号
            </Button>
          }
        >
          <Table
            loading={productModelLoading}
            columns={productModelColumns}
            dataSource={productModels}
            rowKey="id"
            scroll={{ x: 900 }}
            pagination={{
              showSizeChanger: true,
              showQuickJumper: true,
              showTotal: (total) => `共 ${total} 条`
            }}
          />
        </Card>
      )
    },
    {
      key: 'warranty-rules',
      label: '保修规则管理',
      children: (
        <Card
          extra={
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAddWarrantyRule}>
              新增规则
            </Button>
          }
        >
          <Table
            loading={warrantyRuleLoading}
            columns={warrantyRuleColumns}
            dataSource={warrantyRules}
            rowKey="id"
            scroll={{ x: 900 }}
            pagination={{
              showSizeChanger: true,
              showQuickJumper: true,
              showTotal: (total) => `共 ${total} 条`
            }}
          />
        </Card>
      )
    },
    {
      key: 'service-providers',
      label: '服务网点管理',
      children: (
        <Card
          extra={
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAddServiceProvider}>
              新增网点
            </Button>
          }
        >
          <Table
            loading={serviceProviderLoading}
            columns={serviceProviderColumns}
            dataSource={serviceProviders}
            rowKey="id"
            scroll={{ x: 1000 }}
            pagination={{
              showSizeChanger: true,
              showQuickJumper: true,
              showTotal: (total) => `共 ${total} 条`
            }}
          />
        </Card>
      )
    },
    {
      key: 'issue-types',
      label: '问题类型管理',
      children: (
        <Card
          extra={
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAddIssueType}>
              新增类型
            </Button>
          }
        >
          <Table
            loading={issueTypeLoading}
            columns={issueTypeColumns}
            dataSource={issueTypes}
            rowKey="id"
            scroll={{ x: 800 }}
            pagination={{
              showSizeChanger: true,
              showQuickJumper: true,
              showTotal: (total) => `共 ${total} 条`
            }}
          />
        </Card>
      )
    },
    {
      key: 'users',
      label: '用户管理',
      children: (
        <Card
          extra={
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAddUser}>
              新增用户
            </Button>
          }
        >
          <Table
            loading={userLoading}
            columns={userColumns}
            dataSource={users}
            rowKey="id"
            scroll={{ x: 800 }}
            pagination={{
              showSizeChanger: true,
              showQuickJumper: true,
              showTotal: (total) => `共 ${total} 条`
            }}
          />
        </Card>
      )
    }
  ]

  return (
    <div>
      <Card>
        <Tabs items={tabItems} />
      </Card>

      <Modal
        title={editingProductModel ? '编辑产品型号' : '新增产品型号'}
        open={productModelModalOpen}
        onOk={handleProductModelSubmit}
        onCancel={() => setProductModelModalOpen(false)}
        confirmLoading={productModelModalLoading}
        width={600}
        destroyOnClose
      >
        <Form form={productModelForm} layout="vertical">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="model_code"
                label="型号编码"
                rules={[{ required: true, message: '请输入型号编码' }]}
              >
                <Input placeholder="请输入型号编码" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="model_name"
                label="型号名称"
                rules={[{ required: true, message: '请输入型号名称' }]}
              >
                <Input placeholder="请输入型号名称" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="category"
                label="分类"
                rules={[{ required: true, message: '请输入分类' }]}
              >
                <Input placeholder="请输入分类" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="warranty_months"
                label="保修月数"
                rules={[{ required: true, message: '请输入保修月数' }]}
              >
                <InputNumber min={0} style={{ width: '100%' }} placeholder="请输入保修月数" />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item name="description" label="描述">
                <TextArea rows={3} placeholder="请输入描述" />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      <Modal
        title={editingWarrantyRule ? '编辑保修规则' : '新增保修规则'}
        open={warrantyRuleModalOpen}
        onOk={handleWarrantyRuleSubmit}
        onCancel={() => setWarrantyRuleModalOpen(false)}
        confirmLoading={warrantyRuleModalLoading}
        width={600}
        destroyOnClose
      >
        <Form form={warrantyRuleForm} layout="vertical">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="rule_name"
                label="规则名称"
                rules={[{ required: true, message: '请输入规则名称' }]}
              >
                <Input placeholder="请输入规则名称" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="product_model_id"
                label="适用型号"
                rules={[{ required: true, message: '请选择适用型号' }]}
              >
                <Select placeholder="请选择适用型号">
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
                name="warranty_months"
                label="保修月数"
                rules={[{ required: true, message: '请输入保修月数' }]}
              >
                <InputNumber min={0} style={{ width: '100%' }} placeholder="请输入保修月数" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="is_active"
                label="是否启用"
                valuePropName="checked"
              >
                <Switch />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item name="conditions" label="条件说明">
                <TextArea rows={3} placeholder="请输入条件说明" />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      <Modal
        title={editingServiceProvider ? '编辑服务网点' : '新增服务网点'}
        open={serviceProviderModalOpen}
        onOk={handleServiceProviderSubmit}
        onCancel={() => setServiceProviderModalOpen(false)}
        confirmLoading={serviceProviderModalLoading}
        width={600}
        destroyOnClose
      >
        <Form form={serviceProviderForm} layout="vertical">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="provider_name"
                label="网点名称"
                rules={[{ required: true, message: '请输入网点名称' }]}
              >
                <Input placeholder="请输入网点名称" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="contact_person"
                label="联系人"
                rules={[{ required: true, message: '请输入联系人' }]}
              >
                <Input placeholder="请输入联系人" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="phone"
                label="电话"
                rules={[{ required: true, message: '请输入电话' }]}
              >
                <Input placeholder="请输入电话" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="region"
                label="区域"
                rules={[{ required: true, message: '请输入区域' }]}
              >
                <Input placeholder="请输入区域" />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item
                name="address"
                label="地址"
                rules={[{ required: true, message: '请输入地址' }]}
              >
                <Input placeholder="请输入地址" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="is_active"
                label="是否启用"
                valuePropName="checked"
              >
                <Switch />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      <Modal
        title={editingIssueType ? '编辑问题类型' : '新增问题类型'}
        open={issueTypeModalOpen}
        onOk={handleIssueTypeSubmit}
        onCancel={() => setIssueTypeModalOpen(false)}
        confirmLoading={issueTypeModalLoading}
        width={600}
        destroyOnClose
      >
        <Form form={issueTypeForm} layout="vertical">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="issue_name"
                label="问题名称"
                rules={[{ required: true, message: '请输入问题名称' }]}
              >
                <Input placeholder="请输入问题名称" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="issue_code"
                label="问题编码"
                rules={[{ required: true, message: '请输入问题编码' }]}
              >
                <Input placeholder="请输入问题编码" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="handling_hours"
                label="处理时限(小时)"
                rules={[{ required: true, message: '请输入处理时限' }]}
              >
                <InputNumber min={0} style={{ width: '100%' }} placeholder="请输入处理时限" />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item name="description" label="描述">
                <TextArea rows={3} placeholder="请输入描述" />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      <Modal
        title={editingUser ? '编辑用户' : '新增用户'}
        open={userModalOpen}
        onOk={handleUserSubmit}
        onCancel={() => setUserModalOpen(false)}
        confirmLoading={userModalLoading}
        width={600}
        destroyOnClose
      >
        <Form form={userForm} layout="vertical">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="username"
                label="用户名"
                rules={[{ required: true, message: '请输入用户名' }]}
              >
                <Input placeholder="请输入用户名" disabled={!!editingUser} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="full_name"
                label="姓名"
                rules={[{ required: true, message: '请输入姓名' }]}
              >
                <Input placeholder="请输入姓名" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="role"
                label="角色"
                rules={[{ required: true, message: '请选择角色' }]}
              >
                <Select placeholder="请选择角色">
                  {roleOptions.map(item => (
                    <Option key={item.value} value={item.value}>{item.label}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="password"
                label={editingUser ? '密码(留空不修改)' : '密码'}
                rules={editingUser ? [] : [{ required: true, message: '请输入密码' }]}
              >
                <Input.Password placeholder={editingUser ? '留空则不修改密码' : '请输入密码'} />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </div>
  )
}

export default AdminManagement
