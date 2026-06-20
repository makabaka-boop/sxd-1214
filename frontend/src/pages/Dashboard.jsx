import React, { useEffect, useState } from 'react'
import { Row, Col, Card, Table, Statistic, Tag, Spin, Typography } from 'antd'
import {
  FileTextOutlined,
  PlusOutlined,
  FormOutlined,
  TeamOutlined,
  SyncOutlined,
  WarningOutlined
} from '@ant-design/icons'
import ReactECharts from 'echarts-for-react'
import api from '../api/index.js'

const { Title } = Typography

const Dashboard = () => {
  const [loading, setLoading] = useState(true)
  const [overview, setOverview] = useState(null)
  const [issueTrend, setIssueTrend] = useState([])
  const [overdueItems, setOverdueItems] = useState([])
  const [modelRisk, setModelRisk] = useState([])
  const [providerPerformance, setProviderPerformance] = useState([])
  const [missingConfirmations, setMissingConfirmations] = useState([])

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    setLoading(true)
    try {
      const [
        overviewRes,
        trendRes,
        overdueRes,
        riskRes,
        providerRes,
        confirmRes
      ] = await Promise.all([
        api.get('/stats/overview'),
        api.get('/stats/issue-trend'),
        api.get('/stats/overdue-items'),
        api.get('/stats/model-risk'),
        api.get('/stats/provider-performance'),
        api.get('/stats/missing-confirmations')
      ])
      setOverview(overviewRes.data)
      setIssueTrend(trendRes.data || [])
      setOverdueItems(overdueRes.data || [])
      setModelRisk(riskRes.data || [])
      setProviderPerformance(providerRes.data || [])
      setMissingConfirmations(confirmRes.data || [])
    } catch (error) {
      console.error('获取统计数据失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const getTrendOption = () => {
    const series = issueTrend.map((item, index) => {
      const colors = ['#5470c6', '#91cc75', '#fac858', '#ee6666', '#73c0de', '#3ba272', '#fc8452', '#9a60b4']
      return {
        name: item.issue_type,
        type: 'line',
        data: item.counts,
        smooth: true,
        itemStyle: { color: colors[index % colors.length] }
      }
    })

    const dates = issueTrend.length > 0 ? issueTrend[0].dates : []

    return {
      tooltip: {
        trigger: 'axis'
      },
      legend: {
        data: issueTrend.map(item => item.issue_type),
        top: 0
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        top: '15%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: dates
      },
      yAxis: {
        type: 'value',
        minInterval: 1
      },
      series
    }
  }

  const statCards = [
    {
      title: '总数',
      value: overview?.total_cards || 0,
      icon: <FileTextOutlined style={{ fontSize: 28, color: '#1890ff' }} />,
      color: '#1890ff'
    },
    {
      title: '今日新增',
      value: overview?.today_new || 0,
      icon: <PlusOutlined style={{ fontSize: 28, color: '#52c41a' }} />,
      color: '#52c41a'
    },
    {
      title: '待登记',
      value: overview?.pending_register || 0,
      icon: <FormOutlined style={{ fontSize: 28, color: '#faad14' }} />,
      color: '#faad14'
    },
    {
      title: '待分派',
      value: overview?.pending_assign || 0,
      icon: <TeamOutlined style={{ fontSize: 28, color: '#722ed1' }} />,
      color: '#722ed1'
    },
    {
      title: '处理中',
      value: overview?.processing || 0,
      icon: <SyncOutlined style={{ fontSize: 28, color: '#13c2c2' }} />,
      color: '#13c2c2'
    },
    {
      title: '超时数量',
      value: overview?.overdue_count || 0,
      icon: <WarningOutlined style={{ fontSize: 28, color: '#f5222d' }} />,
      color: '#f5222d'
    }
  ]

  const riskLevelColor = (level) => {
    const map = { '高': 'red', '中': 'orange', '低': 'green' }
    return map[level] || 'default'
  }

  const qualityLevelColor = (level) => {
    const map = { '优': 'green', '良': 'blue', '中': 'orange', '低': 'red' }
    return map[level] || 'default'
  }

  const overdueColumns = [
    { title: '序列号', dataIndex: 'serial_number', key: 'serial_number' },
    { title: '型号', dataIndex: 'product_model', key: 'product_model' },
    { title: '服务商', dataIndex: 'service_provider', key: 'service_provider' },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (text) => <Tag color="orange">{text}</Tag>
    },
    {
      title: '超时时长',
      dataIndex: 'overdue_hours',
      key: 'overdue_hours',
      render: (text) => <span style={{ color: '#f5222d', fontWeight: 500 }}>{text} 小时</span>
    }
  ]

  const modelRiskColumns = [
    { title: '型号', dataIndex: 'model_name', key: 'model_name' },
    { title: '型号编码', dataIndex: 'model_code', key: 'model_code' },
    { title: '问题数', dataIndex: 'issue_count', key: 'issue_count' },
    {
      title: '风险等级',
      dataIndex: 'risk_level',
      key: 'risk_level',
      render: (text) => <Tag color={riskLevelColor(text)}>{text}</Tag>
    }
  ]

  const providerColumns = [
    { title: '服务商', dataIndex: 'provider_name', key: 'provider_name' },
    { title: '总工单', dataIndex: 'total_cards', key: 'total_cards' },
    { title: '已完成', dataIndex: 'completed_cards', key: 'completed_cards' },
    {
      title: '完成率',
      dataIndex: 'completion_rate',
      key: 'completion_rate',
      render: (text) => <span>{text}%</span>
    },
    {
      title: '质量等级',
      dataIndex: 'quality_level',
      key: 'quality_level',
      render: (text) => <Tag color={qualityLevelColor(text)}>{text}</Tag>
    }
  ]

  const missingConfirmColumns = [
    { title: '序列号', dataIndex: 'serial_number', key: 'serial_number' },
    { title: '用户', dataIndex: 'user_name', key: 'user_name' },
    { title: '电话', dataIndex: 'user_phone', key: 'user_phone' },
    { title: '完成时间', dataIndex: 'completed_at', key: 'completed_at' },
    {
      title: '待确认天数',
      dataIndex: 'pending_days',
      key: 'pending_days',
      render: (text) => <span style={{ color: '#fa8c16', fontWeight: 500 }}>{text} 天</span>
    }
  ]

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <Spin size="large" tip="加载中..." />
      </div>
    )
  }

  return (
    <div>
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        {statCards.map((card, index) => (
          <Col xs={24} sm={12} md={8} lg={4} key={index}>
            <Card>
              <Row align="middle" gutter={12}>
                <Col>{card.icon}</Col>
                <Col flex="auto">
                  <Statistic
                    title={card.title}
                    value={card.value}
                    valueStyle={{ color: card.color, fontSize: 24 }}
                  />
                </Col>
              </Row>
            </Card>
          </Col>
        ))}
      </Row>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col span={24}>
          <Card title="问题类型趋势">
            <ReactECharts
              option={getTrendOption()}
              style={{ height: 350 }}
              notMerge={true}
              lazyUpdate={true}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} lg={12}>
          <Card title="型号风险统计">
            <Table
              columns={modelRiskColumns}
              dataSource={modelRisk}
              rowKey="model_id"
              pagination={false}
              size="small"
            />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="服务商完成率">
            <Table
              columns={providerColumns}
              dataSource={providerPerformance}
              rowKey="provider_id"
              pagination={false}
              size="small"
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} lg={12}>
          <Card title="超时事项列表">
            <Table
              columns={overdueColumns}
              dataSource={overdueItems}
              rowKey="id"
              pagination={{ pageSize: 5 }}
              size="small"
            />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="缺失用户确认">
            <Table
              columns={missingConfirmColumns}
              dataSource={missingConfirmations}
              rowKey="id"
              pagination={{ pageSize: 5 }}
              size="small"
            />
          </Card>
        </Col>
      </Row>
    </div>
  )
}

export default Dashboard
