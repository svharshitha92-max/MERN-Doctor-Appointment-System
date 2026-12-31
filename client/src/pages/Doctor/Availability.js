import React, { useCallback, useEffect, useState } from "react";
import Layout from "../../components/Layout";
import { Button, Card, Checkbox, Col, DatePicker, Form, InputNumber, Row, TimePicker, Typography, message } from "antd";
import axios from "../../axiosConfig";
import moment from "moment";
import { useSelector } from "react-redux";
import './Availability.css';

const { Title } = Typography;
const { RangePicker } = TimePicker;

const Availability = () => {
  const [form] = Form.useForm();
  const { user } = useSelector((state) => state.user);
  const [doctor, setDoctor] = useState(null);
  const [holidays, setHolidays] = useState([]);
  const [newHoliday, setNewHoliday] = useState(null);
  const [doctorStatus, setDoctorStatus] = useState(null);

  const workingDaysOptions = [
    { label: 'Monday', value: 'Mon' },
    { label: 'Tuesday', value: 'Tue' },
    { label: 'Wednesday', value: 'Wed' },
    { label: 'Thursday', value: 'Thu' },
    { label: 'Friday', value: 'Fri' },
    { label: 'Saturday', value: 'Sat' },
    { label: 'Sunday', value: 'Sun' },
  ];

  const fetchDoctorInfo = useCallback(async () => {
    try {
      const res = await axios.post(
        "/api/doctor/get-doctor-info-by-user-id",
        {},
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );
      if (res.data.success) {
        setDoctor(res.data.data);
        setDoctorStatus(res.data.data.status);
        form.setFieldsValue({
          workingDays: res.data.data.workingDays || [],
          morningShift: res.data.data.morningShift && res.data.data.morningShift.length === 2 
            ? [moment(res.data.data.morningShift[0], "HH:mm"), moment(res.data.data.morningShift[1], "HH:mm")] 
            : [],
          afternoonShift: res.data.data.afternoonShift && res.data.data.afternoonShift.length === 2 
            ? [moment(res.data.data.afternoonShift[0], "HH:mm"), moment(res.data.data.afternoonShift[1], "HH:mm")] 
            : [],
          slotDurationMinutes: res.data.data.slotDurationMinutes || 15
        });
        setHolidays(res.data.data.holidays || []);
      }
    } catch (error) {
      message.error("Failed to fetch doctor information");
    }
  }, [form]);

  useEffect(() => {
    fetchDoctorInfo();
  }, [fetchDoctorInfo]);

  const onFinish = async (values) => {
    try {
      const response = await axios.post(
        "/api/doctor/set-availability",
        {
          workingDays: values.workingDays,
          morningShift: values.morningShift ? [
            moment(values.morningShift[0]).format("HH:mm"),
            moment(values.morningShift[1]).format("HH:mm")
          ] : [],
          afternoonShift: values.afternoonShift ? [
            moment(values.afternoonShift[0]).format("HH:mm"),
            moment(values.afternoonShift[1]).format("HH:mm")
          ] : [],
          slotDurationMinutes: values.slotDurationMinutes,
          holidays: holidays
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );
      
      if (response.data.success) {
        message.success(response.data.message);
        fetchDoctorInfo(); // Refresh data
      } else {
        message.error(response.data.message);
      }
    } catch (error) {
      message.error("Something went wrong");
    }
  };

  const addHoliday = () => {
    if (newHoliday) {
      const formattedDate = moment(newHoliday).format("DD-MM-YYYY");
      if (!holidays.includes(formattedDate)) {
        setHolidays([...holidays, formattedDate]);
        setNewHoliday(null);
      } else {
        message.warning("This date is already in your holidays list");
      }
    }
  };

  const removeHoliday = (date) => {
    setHolidays(holidays.filter(holiday => holiday !== date));
  };

  return (
    <Layout>
      <div className="availability-container">
        <Title level={2}>Manage Availability</Title>
        
        {doctorStatus === "pending" && (
          <div style={{ 
            background: 'linear-gradient(135deg, #ff9800, #ff5722)', 
            color: 'white', 
            padding: '20px', 
            borderRadius: '12px', 
            marginBottom: '25px',
            textAlign: 'center',
            boxShadow: '0 4px 15px rgba(255, 152, 0, 0.3)',
            border: '1px solid rgba(255, 255, 255, 0.2)'
          }}>
            <h3 style={{ margin: 0, fontSize: '1.4rem', fontWeight: '600' }}>
              ⚠️ Application Pending Approval
            </h3>
            <p style={{ margin: '8px 0 0 0', fontSize: '1.1rem' }}>
              Your doctor application is currently under review. You will have limited access until approved.
            </p>
          </div>
        )}
        
        {doctorStatus === "rejected" && (
          <div style={{ 
            background: 'linear-gradient(135deg, #f44336, #d32f2f)', 
            color: 'white', 
            padding: '20px', 
            borderRadius: '12px', 
            marginBottom: '25px',
            textAlign: 'center',
            boxShadow: '0 4px 15px rgba(244, 67, 54, 0.3)',
            border: '1px solid rgba(255, 255, 255, 0.2)'
          }}>
            <h3 style={{ margin: 0, fontSize: '1.4rem', fontWeight: '600' }}>
              ❌ Application Rejected
            </h3>
            <p style={{ margin: '8px 0 0 0', fontSize: '1.1rem' }}>
              Your doctor application has been rejected. Please contact support for more information.
            </p>
          </div>
        )}
        
        {doctorStatus === "approved" ? (
          <Card title="Working Hours and Days">
            <div style={{ 
              background: 'linear-gradient(135deg, #4CAF50, #45a049)', 
              color: 'white', 
              padding: '15px', 
              borderRadius: '8px', 
              marginBottom: '20px',
              border: '1px solid rgba(255, 255, 255, 0.3)'
            }}>
              <h4 style={{ margin: '0 0 10px 0' }}>⏰ Two-Shift Schedule</h4>
              <p style={{ margin: 0, fontSize: '0.95rem' }}>
                Doctors work in two shifts with a mandatory 1-hour break between them. 
                Please set your morning shift and afternoon shift timings.
              </p>
            </div>
            
            <Form
              form={form}
              layout="vertical"
              onFinish={onFinish}
              initialValues={{
                slotDurationMinutes: 15
              }}
            >
              <Row gutter={16}>
                <Col span={24}>
                  <Form.Item
                    name="workingDays"
                    label="Working Days"
                    rules={[{ required: true, message: 'Please select at least one working day' }]}
                  >
                    <Checkbox.Group options={workingDaysOptions} />
                  </Form.Item>
                </Col>
                
                <Col span={12}>
                  <Form.Item
                    name="morningShift"
                    label="Morning Shift"
                    rules={[{ required: true, message: 'Please select your morning shift timings' }]}
                  >
                    <TimePicker.RangePicker format="HH:mm" minuteStep={15} />
                  </Form.Item>
                </Col>
                
                <Col span={12}>
                  <Form.Item
                    name="afternoonShift"
                    label="Afternoon Shift"
                    rules={[{ required: true, message: 'Please select your afternoon shift timings' }]}
                  >
                    <TimePicker.RangePicker format="HH:mm" minuteStep={15} />
                  </Form.Item>
                </Col>
                
                <Col span={12}>
                  <Form.Item
                    name="slotDurationMinutes"
                    label="Appointment Slot Duration (minutes)"
                    rules={[{ required: true, message: 'Please enter slot duration' }]}
                  >
                    <InputNumber min={5} max={240} step={5} />
                  </Form.Item>
                </Col>
              </Row>
              
              <Card title="Holidays" style={{ marginBottom: 20 }}>
                <Row gutter={16}>
                  <Col span={16}>
                    <Form.Item label="Add Holiday">
                      <DatePicker 
                        value={newHoliday} 
                        onChange={(date) => setNewHoliday(date)} 
                        format="DD-MM-YYYY" 
                        placeholder="Select a holiday"
                      />
                    </Form.Item>
                  </Col>
                  <Col span={8}>
                    <Button 
                      type="primary" 
                      onClick={addHoliday}
                      style={{ marginTop: 30 }}
                    >
                      Add Holiday
                    </Button>
                  </Col>
                </Row>
                
                {holidays.length > 0 && (
                  <div>
                    <Title level={5}>Current Holidays:</Title>
                    <ul>
                      {holidays.map((holiday, index) => (
                        <li key={index}>
                          {holiday} 
                          <Button 
                            type="link" 
                            danger 
                            onClick={() => removeHoliday(holiday)}
                            style={{ marginLeft: 10 }}
                          >
                            Remove
                          </Button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </Card>
              
              <Button type="primary" htmlType="submit">
                Update Availability
              </Button>
            </Form>
          </Card>
        ) : (
          <Card>
            <div style={{ textAlign: 'center', padding: '40px' }}>
              <Title level={3}>
                {doctorStatus === "pending" 
                  ? "Availability settings will be available after your application is approved" 
                  : "Availability settings are not available"}
              </Title>
              <p>
                {doctorStatus === "pending" 
                  ? "Your doctor application is currently under review. You will be able to manage your availability once approved." 
                  : "You don't have permission to manage availability."}
              </p>
            </div>
          </Card>
        )}
      </div>
    </Layout>
  );
};

export default Availability;