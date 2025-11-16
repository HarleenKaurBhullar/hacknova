import React from "react";
import { Link } from "react-router-dom";
function Register_page() {
  return (
    <>
      {/* REGISTER FORM */}
      <div className="w-full h-screen flex justify-center items-center bg-blue-50">
        <div className="bg-white p-8 rounded-lg shadow-lg w-96">
          <h2 className="text-2xl font-bold text-center mb-6 text-blue-700">
            Create Your Account
          </h2>

          {/* Full Name */}
          <label className="block mb-1 text-gray-700">Full Name</label>
          <input
            type="text"
            placeholder="Enter your full name"
            className="w-full px-3 py-2 border rounded-md mb-4 outline-none"
          />

          {/* Email */}
          <label className="block mb-1 text-gray-700">Email</label>
          <input
            type="email"
            placeholder="Enter your email"
            className="w-full px-3 py-2 border rounded-md mb-4 outline-none"
          />

          {/* Password */}
          <label className="block mb-1 text-gray-700">Password</label>
          <input
            type="password"
            placeholder="Create a password"
            className="w-full px-3 py-2 border rounded-md mb-4 outline-none"
          />

          {/* Confirm Password */}
          <label className="block mb-1 text-gray-700">Confirm Password</label>
          <input
            type="password"
            placeholder="Re-enter your password"
            className="w-full px-3 py-2 border rounded-md mb-6 outline-none"
          />

          {/* Register Button */}
          <button className="w-full bg-blue-600 text-white py-2 rounded-md hover:bg-blue-800 transition">
            Register
          </button>

          <p className="text-center text-sm mt-4 text-gray-600">
            Already have an account?{" "}
            <Link to="/login" className="text-blue-600 cursor-pointer">
              Login
            </Link>
          </p>
        </div>
      </div>
    </>
  );
}

export default Register_page;
