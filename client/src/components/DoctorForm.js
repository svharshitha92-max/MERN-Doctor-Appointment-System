import { Button, Col, Form, Input, Row, TimePicker, Upload } from "antd";
import { UploadOutlined } from "@ant-design/icons";
import moment from "moment";
import React from "react";
import { useNavigate } from "react-router-dom";

function DoctorForm({ onFinish, initialValues }) {
  const navigate = useNavigate();
  const [form] = Form.useForm();
  
  const normFile = (e) => {
    if (Array.isArray(e)) {
      return e;
    }
    return e?.fileList;
  };

  return (
    <Form
      form={form}
      layout="vertical"
      onFinish={onFinish}
      initialValues={{
        ...initialValues,
        ...(initialValues && {
          morningShift: initialValues?.morningShift && initialValues?.morningShift.length === 2 ? [
            moment(initialValues?.morningShift[0], "HH:mm"),
            moment(initialValues?.morningShift[1], "HH:mm"),
          ] : [],
          afternoonShift: initialValues?.afternoonShift && initialValues?.afternoonShift.length === 2 ? [
            moment(initialValues?.afternoonShift[0], "HH:mm"),
            moment(initialValues?.afternoonShift[1], "HH:mm"),
          ] : [],
        }),
      }}
    >
      <h1 className="card-title mt-3">Personal Information</h1>
      <Row gutter={20}>
        <Col span={8} xs={24} sm={24} lg={8}>
          <Form.Item
            required
            label="First Name"
            name="firstName"
            rules={[{ required: true, message: 'Please enter your first name' }]}
          >
            <Input placeholder="First Name" />
          </Form.Item>
        </Col>
        <Col span={8} xs={24} sm={24} lg={8}>
          <Form.Item
            required
            label="Last Name"
            name="lastName"
            rules={[{ required: true, message: 'Please enter your last name' }]}
          >
            <Input placeholder="Last Name" />
          </Form.Item>
        </Col>
        <Col span={8} xs={24} sm={24} lg={8}>
          <Form.Item
            required
            label="Phone Number"
            name="phoneNumber"
            rules={[
              { required: true, message: 'Please enter your phone number' },
              { 
                pattern: /^[6-9][0-9]{9}$/, 
                message: 'Phone number must be 10 digits and start with 6, 7, 8, or 9' 
              }
            ]}
          >
            <Input placeholder="Phone Number" maxLength={10} />
          </Form.Item>
        </Col>
        <Col span={8} xs={24} sm={24} lg={8}>
          <Form.Item
            required
            label="Address"
            name="address"
            rules={[{ required: true, message: 'Please enter your address' }]}
          >
            <Input placeholder="Address" />
          </Form.Item>
        </Col>
        <Col span={8} xs={24} sm={24} lg={8}>
          <Form.Item
            required
            label="Password"
            name="password"
            rules={[
              { required: true, message: 'Please enter a password' },
              { min: 6, message: 'Password must be at least 6 characters' }
            ]}
          >
            <Input.Password placeholder="Password" />
          </Form.Item>
        </Col>
        <Col span={8} xs={24} sm={24} lg={8}>
          <Form.Item
            required
            label="Confirm Password"
            name="confirmPassword"
            dependencies={['password']}
            rules={[
              { required: true, message: 'Please confirm your password' },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('password') === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error('The two passwords do not match!'));
                },
              }),
            ]}
          >
            <Input.Password placeholder="Confirm Password" />
          </Form.Item>
        </Col>
      </Row>

      <hr />
      <h1 className="card-title mt-3">Professional Information</h1>
      <Row gutter={20}>
        <Col span={8} xs={24} sm={24} lg={8}>
          <Form.Item
            required
            label="Specialization"
            name="specialization"
            rules={[{ required: true, message: 'Please enter your specialization' }]}
          >
            <Input placeholder="Specialization" />
          </Form.Item>
        </Col>
        <Col span={8} xs={24} sm={24} lg={8}>
          <Form.Item
            required
            label="Experience"
            name="experience"
            rules={[
              { required: true, message: 'Please enter your experience' },
              {
                type: 'number',
                min: 0,
                max: 70,
                transform: (value) => Number(value),
                message: 'Experience must be a positive number between 0 and 70 years'
              }
            ]}
          >
            <Input placeholder="Experience (in years)" type="number" min="0" max="70" />
          </Form.Item>
        </Col>
        <Col span={8} xs={24} sm={24} lg={8}>
          <Form.Item
            required
            label="Fee Per Consultation"
            name="feePerConsultation"
            rules={[
              { required: true, message: 'Please enter consultation fee' },
              {
                type: 'number',
                min: 1,
                max: 100000,
                transform: (value) => Number(value),
                message: 'Fee must be a positive number between 1 and 100000'
              }
            ]}
          >
            <Input placeholder="Fee Per Consultation" type="number" min="1" max="100000" />
          </Form.Item>
        </Col>
        <Col span={8} xs={24} sm={24} lg={8}>
          <Form.Item
            required
            label="Morning Shift"
            name="morningShift"
            rules={[{ required: true, message: 'Please select your morning shift timings' }]}
          >
            <TimePicker.RangePicker format="HH:mm" minuteStep={15} />
          </Form.Item>
        </Col>
        <Col span={8} xs={24} sm={24} lg={8}>
          <Form.Item
            required
            label="Afternoon Shift"
            name="afternoonShift"
            rules={[{ required: true, message: 'Please select your afternoon shift timings' }]}
          >
            <TimePicker.RangePicker format="HH:mm" minuteStep={15} />
          </Form.Item>
        </Col>
        <Col span={8} xs={24} sm={24} lg={8}>
          <Form.Item
            required
            label="Medical College"
            name="medicalCollege"
            rules={[{ required: true, message: 'Please enter your medical college' }]}
          >
            <Input placeholder="Medical College" />
          </Form.Item>
        </Col>
        <Col span={8} xs={24} sm={24} lg={8}>
          <Form.Item
            required
            label="Graduation Year"
            name="graduationYear"
            rules={[
              { required: true, message: 'Please enter graduation year' },
              {
                type: 'number',
                min: 1900,
                max: new Date().getFullYear(),
                transform: (value) => Number(value),
                message: `Year must be between 1900 and ${new Date().getFullYear()}`
              }
            ]}
          >
            <Input placeholder="Graduation Year" type="number" min="1900" max={new Date().getFullYear()} />
          </Form.Item>
        </Col>
        <Col span={8} xs={24} sm={24} lg={8}>
          <Form.Item
            label="Clinic/Hospital Name"
            name="clinicName"
            rules={[{ required: false, message: 'Please enter your clinic or hospital name' }]}
          >
            <Input placeholder="Clinic/Hospital Name" />
          </Form.Item>
        </Col>
      </Row>

      <hr />
      <h1 className="card-title mt-3">Required Documents</h1>
      <Row gutter={20}>
        <Col span={8} xs={24} sm={24} lg={8}>
          <Form.Item
            name="photo"
            label="Profile Photo"
            valuePropName="fileList"
            getValueFromEvent={normFile}
            rules={[{ required: true, message: 'Please upload your profile photo' }]}
          >
            <Upload name="photo" listType="picture" maxCount={1}>
              <Button icon={<UploadOutlined />}>Upload Photo</Button>
            </Upload>
          </Form.Item>
        </Col>
        <Col span={8} xs={24} sm={24} lg={8}>
          <Form.Item
            name="mbbsCertificate"
            label="MBBS Certificate"
            valuePropName="fileList"
            getValueFromEvent={normFile}
            rules={[{ required: true, message: 'Please upload your MBBS certificate' }]}
          >
            <Upload name="mbbsCertificate" listType="picture" maxCount={1}>
              <Button icon={<UploadOutlined />}>Upload MBBS Certificate</Button>
            </Upload>
          </Form.Item>
        </Col>
        <Col span={8} xs={24} sm={24} lg={8}>
          <Form.Item
            name="internshipCertificate"
            label="Internship Certificate"
            valuePropName="fileList"
            getValueFromEvent={normFile}
            rules={[{ required: true, message: 'Please upload your internship certificate' }]}
          >
            <Upload name="internshipCertificate" listType="picture" maxCount={1}>
              <Button icon={<UploadOutlined />}>Upload Internship Certificate</Button>
            </Upload>
          </Form.Item>
        </Col>
      </Row>

      <div className="d-flex justify-content-between">
        <Button className="secondary-button" onClick={() => navigate("/login")}>
          BACK TO LOGIN
        </Button>
        <Button className="primary-button" htmlType="submit">
          SUBMIT APPLICATION
        </Button>
      </div>
    </Form>
  );
}

export default DoctorForm;