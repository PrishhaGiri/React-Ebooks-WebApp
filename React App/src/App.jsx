
import React from 'react';

import Home from './components/Home';
import Login from './components/Login';
import Course from './components/Course';
import Signup from './components/Signup';
import { Routes, Route, Navigate } from 'react-router-dom';

import Bonus from './components/Bonus';
import Now from './components/Now';
import Event from './components/Event';
import Farm from './components/Farm';
import Liist from './components/Liist';

import { useAuth } from './context-api/AuthContext';

function App() {
    const { token } = useAuth();

    console.log(token);

    return (
        <Routes>
            {token ? (
                <>
                    <Route path="/" element={<Home />} />
                    <Route path="/course" element={<Course />} />
                    <Route path="/list" element={<Liist />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                </>
            ) : (
                <>
                    <Route path="/" element={<Navigate to="/login" replace />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/signup" element={<Signup />} />
                    <Route path="/bonus" element={<Bonus />} />
                    <Route path="/now" element={<Now />} />
                    <Route path="/event" element={<Event />} />
                    <Route path="/form" element={<Farm />} />
                    <Route path="/list" element={<Liist />} />
                    <Route path="*" element={<Navigate to="/login" replace />} />
                </>
            )}
        </Routes>
    );
}

export default App;

