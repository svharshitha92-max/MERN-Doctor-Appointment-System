import React from "react";
import { useNavigate } from "react-router-dom";

function Doctor({ doctor }) {
  const navigate = useNavigate();
  
  // Debugging: Log doctor object
  React.useEffect(() => {
    console.log("Doctor component rendered with doctor:", doctor);
  }, [doctor]);
  
  const handleBookAppointment = () => {
    console.log("Doctor clicked:", doctor);
    console.log("Doctor ID:", doctor._id);
    if (doctor._id) {
      navigate(`/book-appointment/${doctor._id}`);
    } else {
      console.error("Doctor ID is missing");
    }
  };
  
  // Check if doctor object has required properties
  if (!doctor) {
    console.error("Doctor object is null or undefined");
    return null; // Return null instead of showing "Doctor Not Found"
  }
  
  if (!doctor.firstName || !doctor.lastName) {
    console.error("Doctor object is missing required properties:", doctor);
    return null; // Return null instead of showing "Invalid Doctor Data"
  }
  
  return (
    <div className="card p-2 doctor" onClick={handleBookAppointment} style={{ cursor: 'pointer' }}>
        <div className="row">
          {/* Removed profile photo as per requirements */}
          <div className="col-md-12">
            <h1 className="card-title">
              {doctor.firstName} {doctor.lastName}
            </h1>
            <hr />
            <p>
              <b>Specialization : </b> {doctor.specialization}
            </p>
            <p>
              <b>Experience : </b> {doctor.experience} years
            </p>
            <p>
              <b>Phone Number : </b> {doctor.phoneNumber}
            </p>
            <p>
              <b>Address : </b> {doctor.address}
            </p>
            {doctor.clinicName && (
              <p>
                <b>Clinic/Hospital : </b> {doctor.clinicName}
              </p>
            )}
            <p>
              <b>Fee Per Visit : </b> {doctor.feePerConsultation}
            </p>
            <p>
              <b>Morning Shift : </b>{" "}
              {doctor.morningShift?.length === 2
                ? `${doctor.morningShift[0]} - ${doctor.morningShift[1]}`
                : "Not set"}
            </p>
            <p>
              <b>Afternoon Shift : </b>{" "}
              {doctor.afternoonShift?.length === 2
                ? `${doctor.afternoonShift[0]} - ${doctor.afternoonShift[1]}`
                : "Not set"}
            </p>
          </div>
        </div>
      </div>
  );
}

export default Doctor;