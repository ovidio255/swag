import React from "react";
import { Outlet } from "react-router-dom";
import { motion } from "framer-motion";

const MotionSection = motion.section;

const DashboardLayout = () => {
  return (
    <MotionSection
      className="dashboard-shell"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
    >
      <div className="dashboard-shell__content">
        <Outlet />
      </div>
    </MotionSection>
  );
};

export default DashboardLayout;
