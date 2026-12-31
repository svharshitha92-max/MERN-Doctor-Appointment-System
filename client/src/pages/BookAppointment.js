import { Button, Col, DatePicker, Row, Select, Card } from "antd";
import React, { useEffect, useState } from "react";
import Layout from "../components/Layout";
import { useDispatch, useSelector } from "react-redux";
import { showLoading, hideLoading } from "../redux/alertsSlice";
import { toast } from "react-hot-toast";
import axios from "../axiosConfig";
import { useNavigate, useParams } from "react-router-dom";

import moment from "moment";

const { Option } = Select;

function BookAppointment() {
  const [isAvailable, setIsAvailable] = useState(false);
  const navigate = useNavigate();
  const [date, setDate] = useState();
  const [time, setTime] = useState();
  const [availableSlots, setAvailableSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [symptoms, setSymptoms] = useState([]);
  const { user } = useSelector((state) => state.user);
  const [doctor, setDoctor] = useState(null);
  const params = useParams();
  const dispatch = useDispatch();

  // Common symptoms/diseases list
  const commonSymptoms = [
    "Fever",
    "Cough",
    "Headache",
    "Cold",
    "Flu",
    "Stomach Pain",
    "Back Pain",
    "Joint Pain",
    "Allergies",
    "Skin Rash",
    "Sore Throat",
    "Nausea",
    "Vomiting",
    "Diarrhea",
    "Fatigue",
    "Dizziness",
    "Shortness of Breath",
    "Chest Pain",
    "High Blood Pressure",
    "Diabetes",
    "Anxiety",
    "Depression",
    "Insomnia",
    "Weight Loss",
    "Weight Gain",
    "Eye Problems",
    "Ear Problems",
    "Nose Problems",
    "Throat Problems",
    "Dental Problems"
  ];

  const getDoctorData = async () => {
    try {
      console.log("Fetching doctor data for ID:", params.doctorId);
      dispatch(showLoading());
      const response = await axios.post(
        "/api/doctor/get-doctor-info-by-id",
        {
          doctorId: params.doctorId,
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      dispatch(hideLoading());
      console.log("Doctor data response:", response);
      if (response.data.success) {
        const d = response.data.data;
        console.log("Doctor data:", d);
        // Set doctor with new shift structure
        setDoctor(d);
      } else {
        console.error("Failed to fetch doctor data:", response.data);
        toast.error(response.data.message || "Failed to load doctor information");
        // Redirect to home page if doctor not found
        if (response.data.message === "Doctor not found") {
          navigate("/");
        }
      }
    } catch (error) {
      console.log("Error fetching doctor data:", error);
      dispatch(hideLoading());
      toast.error("Error loading doctor information: " + (error.response?.data?.message || error.message));
      // Redirect to home page on error
      navigate("/");
    }
  };
  const checkAvailability = async () => {
    // Validate that date and time are selected
    if (!date || !time) {
      toast.error("Please select both date and time");
      return;
    }
    if (!availableSlots.includes(time)) {
      toast.error("Please select an available appointment time");
      return;
    }

    // Additional validation to ensure selected date/time is not in the past
    const selectedDateTime = moment(`${date} ${time}`, "DD-MM-YYYY HH:mm");
    const currentDateTime = moment();
    
    if (selectedDateTime.isBefore(currentDateTime)) {
      toast.error("Cannot book appointments in the past. Please select a future date and time.");
      return;
    }
    try {
      dispatch(showLoading());
      const response = await axios.post(
        "/api/user/check-booking-avilability",
        {
          doctorId: params.doctorId,
          date: date,
          time: time,
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );
      dispatch(hideLoading());
      if (response.data.success) {
        toast.success(response.data.message);
        setIsAvailable(true);
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      console.error("Availability check error:", error);
      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Failed to check appointment availability"
      );
      dispatch(hideLoading());
    }
  };
  const bookNow = async () => {
    setIsAvailable(false);
    
    // Validate all required fields
    if (!date || !time) {
      toast.error("Please select both date and time");
      return;
    }
    if (!availableSlots.includes(time)) {
      toast.error("Please select an available appointment time");
      return;
    }

    // Check if symptoms are selected
    if (symptoms.length === 0) {
      toast.error("Please select at least one symptom");
      return;
    }

    const selectedDateTime = moment(`${date} ${time}`, "DD-MM-YYYY HH:mm");
    const currentDateTime = moment();
    
    if (selectedDateTime.isBefore(currentDateTime)) {
      toast.error("Cannot book appointments in the past. Please select a future date and time.");
      return;
    }

    try {
      dispatch(showLoading());
      const response = await axios.post(
        "/api/user/book-appointment",
        {
          doctorId: params.doctorId,
          userId: user._id,
          doctorInfo: {
            firstName: doctor.firstName || '',
            lastName: doctor.lastName || '',
            phoneNumber: doctor.phoneNumber || '',
            specialization: doctor.specialization || '',
            address: doctor.address || '',
            feePerConsultation: doctor.feePerConsultation || 0
          },
          userInfo: {
            name: user.name || '',
            email: user.email || '',
            phoneNumber: user.phoneNumber || ''
          },
          date: date,
          time: time,
          symptoms: symptoms
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      dispatch(hideLoading());
      if (response.data.success) {
        if (response.data.data?.doctorNotified === false) {
          toast.error(
            `Appointment saved, but the doctor notification could not be delivered. Reference: ${response.data.data.appointmentId}`
          );
        } else {
          toast.success(response.data.message);
        }
        navigate('/appointments');
      } else {
        toast.error(response.data.message || "Failed to book appointment");
      }
    } catch (error) {
      console.error("Booking error:", error);
      const errorMessage = error.response?.data?.message || error.message || "Error booking appointment";
      toast.error(errorMessage);
      dispatch(hideLoading());
    }
  };

  useEffect(() => {
    getDoctorData();
  }, []);

  useEffect(() => {
    if (!date) {
      setAvailableSlots([]);
      setSlotsLoading(false);
      return undefined;
    }

    let isCurrentRequest = true;
    const getAvailableSlots = async () => {
      setSlotsLoading(true);
      try {
        const response = await axios.post(
          "/api/doctor/available-slots",
          { doctorId: params.doctorId, date },
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
          }
        );

        if (isCurrentRequest) {
          if (response.data.success && Array.isArray(response.data.data)) {
            const slots = response.data.data.filter((slot) => {
              return date !== moment().format("DD-MM-YYYY") ||
                moment(`${date} ${slot}`, "DD-MM-YYYY HH:mm").isSameOrAfter(moment());
            });
            setAvailableSlots(slots);
          } else {
            setAvailableSlots([]);
            toast.error(response.data.message || "Failed to load appointment times");
          }
        }
      } catch (error) {
        if (isCurrentRequest) {
          setAvailableSlots([]);
          toast.error(error.response?.data?.message || "Error loading appointment times");
        }
      } finally {
        if (isCurrentRequest) {
          setSlotsLoading(false);
        }
      }
    };

    getAvailableSlots();
    return () => {
      isCurrentRequest = false;
    };
  }, [date, params.doctorId]);

  return (
    <Layout>
      {doctor && (
        <div>
          <h1 className="page-title">
            {doctor.firstName} {doctor.lastName}
          </h1>
          <hr />
          <Row gutter={20} className="mt-5" align="middle">

            <Col span={8} sm={24} xs={24} lg={8}>
              <div style={{
                width: '100%',
                height: 400,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'linear-gradient(135deg, #e0e7ff 0%, #f5f3ff 100%)',
                borderRadius: 12,
                border: '1px solid #e5e7eb'
              }}>
                <span className="gradient-text" style={{ fontSize: 28, fontWeight: 700 }}>
                  Book Your Appointment
                </span>
              </div>
            </Col>
            <Col span={8} sm={24} xs={24} lg={8}>
              <h1 className="normal-text">
                <b>Appointment Hours :</b> 08:00 - 19:45
              </h1>
              <p>
                <b>Phone Number : </b>
                {doctor.phoneNumber}
              </p>
              <p>
                <b>Address : </b>
                {doctor.address}
              </p>
              {doctor.clinicName && (
                <p>
                  <b>Clinic/Hospital : </b>
                  {doctor.clinicName}
                </p>
              )}
              <p>
                <b>Fee per Visit : </b>
                {doctor.feePerConsultation}
              </p>
              <div className="d-flex flex-column pt-2 mt-2">
                <DatePicker
                  format="DD-MM-YYYY"
                  placeholder="Select appointment date"
                  disabledDate={(current) => {
                    return current && current < moment().startOf("day");
                  }}
                  showToday={true}
                  onChange={(value) => {
                    setDate(value ? moment(value).format("DD-MM-YYYY") : undefined);
                    setTime(undefined);
                    setAvailableSlots([]);
                    setSlotsLoading(Boolean(value));
                    setIsAvailable(false);
                  }}
                />
                <Select
                  className="mt-3"
                  style={{ width: "100%" }}
                  placeholder={date ? "Select appointment time" : "Select a date first"}
                  value={time}
                  loading={slotsLoading}
                  disabled={!date || slotsLoading}
                  notFoundContent={
                    slotsLoading
                      ? "Loading available times..."
                      : "No available times for this date"
                  }
                  onChange={(value) => {
                    setIsAvailable(false);
                    setTime(value);
                  }}
                >
                  {availableSlots.map((slot) => (
                    <Option key={slot} value={slot}>{slot}</Option>
                  ))}
                </Select>
                <Card title="Select Symptoms" className="mt-3">
                  <Select
                    mode="multiple"
                    style={{ width: '100%' }}
                    placeholder="Select symptoms"
                    value={symptoms}
                    onChange={(value) => setSymptoms(value)}
                    tokenSeparators={[',']}
                  >
                    {commonSymptoms.map(symptom => (
                      <Option key={symptom} value={symptom}>{symptom}</Option>
                    ))}
                  </Select>
                  <p className="text-muted mt-2" style={{ fontSize: '12px', color: '#666' }}>
                    * Select all symptoms that apply to your condition
                  </p>
                </Card>
                
                <p className="text-muted mt-2" style={{ fontSize: '12px', color: '#666' }}>
                  * Only current date and future dates are available for booking
                </p>
                <p className="text-muted mt-1" style={{ fontSize: '12px', color: '#666' }}>
                  * Appointment slots are available every 15 minutes from 08:00 to 19:45
                </p>
              {!isAvailable &&   <Button
                  className="primary-button mt-3 full-width-button"
                  onClick={checkAvailability}
                >
                  Check Availability
                </Button>}

                {isAvailable && (
                  <Button
                    className="primary-button mt-3 full-width-button"
                    onClick={bookNow}
                  >
                    Book Now
                  </Button>
                )}
              </div>
            </Col>
           
          </Row>
        </div>
      )}
    </Layout>
  );
}

export default BookAppointment;