import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';
import { ShieldCheck, User, Building2, Mail, Key, Phone, CreditCard, AlertCircle, CheckCircle2, Camera, ScanFace } from 'lucide-react';
import api from '../services/api';
import * as faceapi from '@vladmandic/face-api';

interface AuthPageProps {
  onLoginSuccess: () => void;
  onBackToHome?: () => void;
}

interface Shop {
  id: number;
  fps_id: string;
  shop_name: string;
  district?: string | null;
  address?: string | null;
  state?: string | null;
}

export const AuthPage: React.FC<AuthPageProps> = ({ onLoginSuccess, onBackToHome }) => {
  const { login } = useAuth();
  const [activeRole, setActiveRole] = useState<UserRole>('beneficiary');
  const [isRegister, setIsRegister] = useState(false);
  const [isFaceRecoveryMode, setIsFaceRecoveryMode] = useState(false);
  const [faceRecoveryStep, setFaceRecoveryStep] = useState<'verify' | 'reset'>('verify');
  const [faceDescriptor, setFaceDescriptor] = useState<number[] | null>(null);
  const [faceResetToken, setFaceResetToken] = useState<string | null>(null);
  const [faceMessage, setFaceMessage] = useState<string | null>(null);
  
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [faceModelsLoaded, setFaceModelsLoaded] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [shops, setShops] = useState<Shop[]>([]);
  const [shopsLoading, setShopsLoading] = useState(false);
  const [shopsError, setShopsError] = useState<string | null>(null);

  const [rationCard, setRationCard] = useState('');
  const [headOfFamily, setHeadOfFamily] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [motherName, setMotherName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [category, setCategory] = useState('BPL');
  const [familyMembersCount, setFamilyMembersCount] = useState<number>(4);
  const [aadhaarLast4, setAadhaarLast4] = useState('');
  const [address, setAddress] = useState('');
  const [district, setDistrict] = useState('Vijayapura');
  const [assignedShopId, setAssignedShopId] = useState<number | ''>('');

  const [designation, setDesignation] = useState('District Supply Officer');
  const [badgeNumber, setBadgeNumber] = useState('DSO-VIJ-001');

  const [dealerCode, setDealerCode] = useState('');
  const [fpsId, setFpsId] = useState('');
  const [dealerName, setDealerName] = useState('');
  const [dealerShopName, setDealerShopName] = useState('');
  const [dealerDistrict, setDealerDistrict] = useState('');
  const [dealerShopAddress, setDealerShopAddress] = useState('');
  const [fpsLoading, setFpsLoading] = useState(false);

  const [officerCode, setOfficerCode] = useState('');
  const [officialEmail, setOfficialEmail] = useState('');
  const [officerName, setOfficerName] = useState('');
  const [password, setPassword] = useState('');

  const FACE_MODEL_URL = 'https://cdn.jsdelivr.net/gh/vladmandic/face-api/model/';

  const loadFaceModels = async () => {
  if (faceModelsLoaded) return;

  try {
    console.log("🔄 Loading Face Lock models...");
    console.log("Model URL:", FACE_MODEL_URL);

    await Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri(FACE_MODEL_URL),
      faceapi.nets.faceLandmark68Net.loadFromUri(FACE_MODEL_URL),
      faceapi.nets.faceRecognitionNet.loadFromUri(FACE_MODEL_URL)
    ]);

    console.log("✅ Face Lock models loaded successfully");

    setFaceModelsLoaded(true);
    setFaceMessage(
      "Face Lock ready. Look at the camera and click Capture Face."
    );

  } catch (error) {
    console.error("❌ Face model loading failed:", error);

    setFaceModelsLoaded(false);

    setErrorMessage(
      "Face Lock models failed to load. Check the browser console."
    );
  }
};

const startFaceCamera = async () => {
  try {
    setErrorMessage(null);
    setFaceMessage(null);

    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("Camera access is not supported by this browser.");
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: false
    });

    console.log("Camera stream:", stream);
    console.log("Video tracks:", stream.getVideoTracks());

    cameraStreamRef.current = stream;

    setCameraActive(true);
    setFaceMessage("Camera connected. Starting preview...");

    requestAnimationFrame(() => {
      const video = videoRef.current;

      if (!video) {
        console.error("❌ Video element not available after render");
        setErrorMessage(
          "Camera started, but video preview could not be created."
        );

        stream.getTracks().forEach((track) => track.stop());
        cameraStreamRef.current = null;
        setCameraActive(false);
        return;
      }

      video.srcObject = stream;
      video.muted = true;
      video.playsInline = true;
      video.autoplay = true;

      video.onloadedmetadata = async () => {
        try {
          await video.play();

          console.log("✅ Video playing");
          console.log("Video readyState:", video.readyState);
          console.log("Video width:", video.videoWidth);
          console.log("Video height:", video.videoHeight);

          setFaceMessage(
            "Camera ready. Position your face clearly inside the frame."
          );

          loadFaceModels()
            .then(() => {
              console.log("✅ Face models loaded");

              setFaceMessage(
                "Face Lock ready. Look at the camera and click Capture Face."
              );
            })
            .catch((error) => {
              console.error("Face model loading error:", error);

              setErrorMessage(
                "Camera is working, but Face Lock models could not be loaded."
              );
            });

        } catch (error) {
          console.error("Video playback error:", error);

          setErrorMessage(
            "Camera opened but video preview could not start."
          );
        }
      };
    });

  } catch (error: any) {
    console.error("Camera error:", error);

    if (error?.name === "NotAllowedError") {
      setErrorMessage(
        "Camera permission was denied. Please allow camera access."
      );
    } else if (error?.name === "NotFoundError") {
      setErrorMessage(
        "No camera was found on this device."
      );
    } else if (error?.name === "NotReadableError") {
      setErrorMessage(
        "The camera is already being used by another application."
      );
    } else {
      setErrorMessage(
        error?.message || "Unable to access the camera."
      );
    }
  }
};


  const stopFaceCamera = () => {
    cameraStreamRef.current?.getTracks().forEach((track) => track.stop());
    cameraStreamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraActive(false);
  };

  const captureFaceDescriptor = async () => {
    if (!faceModelsLoaded) {
  throw new Error(
    'Face Lock is still loading. Please wait a moment and try again.'
  );
}
    if (!videoRef.current || !cameraActive) {
      throw new Error('Please start the camera first.');
    }

    const detection = await faceapi
      .detectSingleFace(videoRef.current, new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 }))
      .withFaceLandmarks()
      .withFaceDescriptor();

    if (!detection) {
      throw new Error('No clear face detected. Look directly at the camera with good lighting and try again.');
    }

    if (detection.detection.score < 0.45) {
      throw new Error('Face detection confidence is low. Move closer and ensure your face is clearly visible.');
    }

    return Array.from(detection.descriptor);
  };
const handleStartFaceRecovery = () => {
  setIsFaceRecoveryMode(true);
  setFaceRecoveryStep('verify');
  setFaceDescriptor(null);
  setFaceResetToken(null);
  setFaceMessage(null);
  setNewPassword('');
  setConfirmNewPassword('');
  setErrorMessage(null);
};
 const handleCaptureRegistrationFace = async () => {
  console.log("📸 CAPTURE FACE BUTTON CLICKED");

  try {
    setLoading(true);
    setErrorMessage(null);
    setFaceMessage("Detecting your face...");

    console.log("cameraActive:", cameraActive);
    console.log("faceModelsLoaded:", faceModelsLoaded);
    console.log("videoRef:", videoRef.current);

    if (!videoRef.current || !cameraActive) {
      throw new Error("Please open the camera first.");
    }

    if (!faceModelsLoaded) {
      throw new Error("Face Lock is still loading. Please wait a moment.");
    }

    console.log("🔍 Starting face detection...");

    const detection = await faceapi
      .detectSingleFace(
        videoRef.current,
        new faceapi.TinyFaceDetectorOptions({
          inputSize: 320,
          scoreThreshold: 0.5
        })
      )
      .withFaceLandmarks()
      .withFaceDescriptor();

    console.log("Detection result:", detection);

    if (!detection) {
      setFaceMessage(
        "❌ No face detected. Look directly at the camera and try again."
      );
      return;
    }

    const descriptor = Array.from(detection.descriptor);

    console.log("✅ Face descriptor generated:", descriptor.length);

    setFaceDescriptor(descriptor);

    setFaceMessage(
      "✅ Face captured successfully! Face Lock is ready."
    );

    stopFaceCamera();

  } catch (error: any) {
    console.error("❌ Face capture error:", error);

    setErrorMessage(
      error?.message || "Could not capture your face."
    );

  } finally {
    setLoading(false);
  }
};
  const handleFaceVerify = async () => {
    if (!rationCard.trim()) {
      setErrorMessage('Please enter your ration card number first.');
      return;
    }
    try {
      setLoading(true);
      setErrorMessage(null);
      const descriptor = await captureFaceDescriptor();
      const res = await api.post('/auth/face/verify', {
        ration_card_number: rationCard.trim(),
        face_descriptor: descriptor
      });
      setFaceDescriptor(descriptor);
      setFaceResetToken(res.data?.reset_token || null);
      setFaceRecoveryStep('reset');
      setFaceMessage(res.data?.message || 'Face verified successfully. Create a new password.');
      stopFaceCamera();
    } catch (error: any) {
      console.error('Face verification error:', error);
      setErrorMessage(error?.response?.data?.detail || error?.message || 'Face verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleFaceResetPassword = async () => {
  console.log("🔐 SET NEW PASSWORD CLICKED");
  console.log("faceResetToken:", faceResetToken);
  console.log("newPassword:", newPassword ? "entered" : "empty");
  console.log("confirmNewPassword:", confirmNewPassword ? "entered" : "empty");

  if (!faceResetToken) {
    console.log("❌ Missing reset token");
    setErrorMessage(
      "Face verification is required before resetting the password."
    );
    return;
  }

  if (newPassword.length < 6) {
    console.log("❌ Password too short");
    setErrorMessage(
      "New password must contain at least 6 characters."
    );
    return;
  }

  if (newPassword !== confirmNewPassword) {
    console.log("❌ Passwords do not match");
    setErrorMessage(
      "New password and confirmation password do not match."
    );
    return;
  }

  try {
    setLoading(true);
    setErrorMessage(null);

    console.log("🔐 Sending password reset request...");

    const res = await api.post(
      "/auth/face/reset-password",
      {
        reset_token: faceResetToken,
        new_password: newPassword
      }
    );

    console.log("✅ Password reset response:", res.data);

    setFaceMessage(
      res.data?.message ||
      "Password reset successfully. You can now sign in with your new password."
    );

    setIsFaceRecoveryMode(false);
    setFaceRecoveryStep("verify");
    setPassword("");
    setNewPassword("");
    setConfirmNewPassword("");
    setFaceDescriptor(null);
    setFaceResetToken(null);

  } catch (error: any) {
    console.error("❌ Face password reset error:", error);
    console.error("Response:", error?.response?.data);
    console.error("Status:", error?.response?.status);

    setErrorMessage(
      error?.response?.data?.detail ||
      error?.message ||
      "Unable to reset password."
    );
  } finally {
    setLoading(false);
  }
};

  useEffect(() => {
    return () => stopFaceCamera();
  }, []);

  const loadShops = async () => {
  setShopsLoading(true);
  setShopsError(null);

  try {
    const response = await api.get('/auth/shops/options');

    const data = Array.isArray(response.data)
      ? response.data
      : [];

    setShops(data);

    if (data.length === 0) {
      setShopsError('No registered FPS shops found.');
    }
  } catch (error: any) {
    console.error('Failed to load FPS shops:', error);

    setShops([]);
    setShopsError(
      error?.response?.data?.detail ||
      'Unable to load registered FPS shops.'
    );
  } finally {
    setShopsLoading(false);
  }
};
useEffect(() => {
  if (isRegister && activeRole === 'beneficiary') {
    loadShops();
  }
}, [activeRole, isRegister]);

  const handleFpsLookup = () => {
    const id = fpsId.trim().toLowerCase();
    if (!id) {
      setErrorMessage('Enter an FPS License ID first.');
      return;
    }

    const shop = shops.find((item) => String(item.fps_id).trim().toLowerCase() === id);

    if (!shop) {
      setErrorMessage(`FPS '${fpsId}' was not found. Please enter a valid registered FPS ID.`);
      return;
    }

    setDealerShopName(
      shop.shop_name || 'Registered FPS Shop'
    );

    setDealerDistrict(
      shop.district || 'Karnataka'
    );
    setDealerShopAddress(shop.address || 'Address not available');
    setErrorMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setLoading(true);

    try {
      if (activeRole === 'beneficiary') {
        if (isFaceRecoveryMode) {
          setErrorMessage('Complete Face Lock verification and password reset using the controls above.');
          return;
        } else if (isRegister) {
          if (!faceDescriptor) {
            setErrorMessage('Please capture your Face Lock before creating the beneficiary account.');
            return;
          }
          if (!assignedShopId) {
            setErrorMessage('Please select your assigned FPS shop.');
            setLoading(false);
            return;
          }

          const res = await api.post('/auth/register/beneficiary', {
            ration_card_number: rationCard,
            head_of_family: headOfFamily,
            father_name: fatherName || null,
            mother_name: motherName || null,
            mobile_number: mobileNumber,
            password,
            category,
            family_members_count: Number(familyMembersCount) || 1,
            aadhaar_last4: aadhaarLast4 || null,
            address: address || null,
            district: district || 'Vijayapura',
            assigned_shop_id: Number(assignedShopId),
            face_descriptor: faceDescriptor
          });
          console.log("NEW BENEFICIARY REGISTER RESPONSE:", res.data);
console.log("NEW BENEFICIARY PROFILE:", res.data.profile);

login(res.data.access_token, 'beneficiary', res.data.profile);
onLoginSuccess();
        } else {
          const res = await api.post('/auth/login/beneficiary', {
            ration_card_number: rationCard,
            password
          });
          login(res.data.access_token, 'beneficiary', res.data.profile);
          onLoginSuccess();
        }
      } else if (activeRole === 'dealer') {
        if (isRegister) {
          if (!fpsId.trim()) {
            setErrorMessage('Please enter an FPS License ID.');
            setLoading(false);
            return;
          }

          if (!dealerShopName) {
            setErrorMessage(
              'Please click Find FPS and verify the registered FPS before registering.'
            );
            setLoading(false);
            return;
          }

          if (!dealerName.trim()) {
            setErrorMessage('Please enter the dealer name.');
            setLoading(false);
            return;
          }

          if (mobileNumber.trim().length !== 10) {
            setErrorMessage('Please enter a valid 10-digit mobile number.');
            setLoading(false);
            return;
          }
        }

        const endpoint = isRegister ? '/auth/register/dealer' : '/auth/login/dealer';

        const payload = isRegister
          ? {
              dealer_code: dealerCode.trim(),
              fps_id: fpsId.trim(),
              name: dealerName.trim(),
              shop_name: String(dealerShopName || 'Registered FPS Shop'),
              contact_number: mobileNumber.trim(),
              password,
              district: String(dealerDistrict || 'Karnataka'),
              shop_address: String(
                dealerShopAddress || 'Address not available'
              )
            }
          : {
              dealer_code_or_fps_id: dealerCode.trim(),
              password
            };
        const res = await api.post(endpoint, payload);
        login(res.data.access_token, 'dealer', res.data.profile);
        onLoginSuccess();
      } else {
        const endpoint = isRegister ? '/auth/register/admin' : '/auth/login/admin';
        const payload = isRegister
          ? {
              officer_code: officerCode,
              official_email: officialEmail,
              name: officerName,
              designation,
              district,
              badge_number: badgeNumber,
              password
            }
          : {
              officer_code_or_email: officerCode,
              password
            };

        const res = await api.post(endpoint, payload);
        login(res.data.access_token, 'admin', res.data.profile);
        onLoginSuccess();
      }
    } catch (err: any) {
      console.error('Auth error:', err.response?.data || err);
      const detail = err.response?.data?.detail;

      if (Array.isArray(detail)) {
        setErrorMessage(detail.map((item: any) => `${item.loc?.join('.')}: ${item.msg}`).join(' | '));
      } else if (typeof detail === 'string') {
        setErrorMessage(detail);
      } else if (err.response?.status === 422) {
        setErrorMessage(
          'Registration data is invalid. Please check all required fields.'
        );
      } else {
        setErrorMessage('Authentication failed. Please check your details.');
      }
    } finally {
      setLoading(false);
    }
  };

  const selectRole = (role: UserRole) => {
    setActiveRole(role);
    setIsFaceRecoveryMode(false);
    setFaceRecoveryStep('verify');
    setFaceDescriptor(null);
    setFaceResetToken(null);
    setFaceMessage(null);
    stopFaceCamera();
    setErrorMessage(null);
    setShopsError(null);
  };

  const toggleRegister = () => {
    setIsRegister(!isRegister);
    setIsFaceRecoveryMode(false);
    setFaceRecoveryStep('verify');
    setFaceDescriptor(null);
    setFaceResetToken(null);
    setFaceMessage(null);
    stopFaceCamera();
    setErrorMessage(null);
    setShopsError(null);
    setPassword('');
  };

  return (
    <div className="max-w-xl mx-auto py-8 px-4">
      <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-800 shadow-2xl relative">
        {onBackToHome && (
          <button
            type="button"
            onClick={onBackToHome}
            className="mb-4 text-xs font-semibold text-amber-400 hover:text-amber-300 flex items-center gap-1 transition"
          >
            ← Back to Home Page
          </button>
        )}

        <div className="absolute -top-12 -right-12 w-48 h-48 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="text-center space-y-2 mb-6">
          <div className="h-12 w-12 rounded-2xl bg-gradient-to-tr from-emerald-600 to-amber-400 p-[2px] mx-auto shadow-emerald">
            <div className="h-full w-full bg-slate-950 rounded-[14px] flex items-center justify-center">
              <ShieldCheck className="w-6 h-6 text-emerald-400" />
            </div>
          </div>
          <h2 className="text-2xl font-extrabold text-slate-100">
            {isRegister ? `${activeRole === 'admin' ? 'Officer' : activeRole === 'dealer' ? 'Dealer' : 'Beneficiary'} Registration` : isFaceRecoveryMode ? 'Face Lock Recovery' : 'AnnaSetu Secure Sign In'}
          </h2>
          <p className="text-xs text-slate-400">
            Role-Based Authentication for Beneficiaries, Licensed Dealers & Government Officers
          </p>
        </div>

        <div className="grid grid-cols-3 gap-1.5 p-1.5 bg-slate-950 rounded-2xl border border-slate-800 mb-6">
          <button type="button" onClick={() => selectRole('beneficiary')} className={`py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${activeRole === 'beneficiary' ? 'bg-emerald-600 text-white shadow-emerald' : 'text-slate-400 hover:text-slate-200'}`}>
            <User className="w-3.5 h-3.5" /> Beneficiary
          </button>
          <button type="button" onClick={() => selectRole('dealer')} className={`py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${activeRole === 'dealer' ? 'bg-amber-600 text-white shadow-gold' : 'text-slate-400 hover:text-slate-200'}`}>
            <Building2 className="w-3.5 h-3.5" /> Dealer / FPS
          </button>
          <button type="button" onClick={() => selectRole('admin')} className={`py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${activeRole === 'admin' ? 'bg-sky-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}>
            <ShieldCheck className="w-3.5 h-3.5" /> Admin / Officer
          </button>
        </div>

        {errorMessage && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {activeRole === 'beneficiary' && (
            <>
              {isFaceRecoveryMode ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20">
                    <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                      <ScanFace className="w-5 h-5" />
                      Face Lock Recovery
                    </div>
                    <p className="text-[11px] text-slate-400 mt-2">
                      Verify your previously enrolled face using your camera. No SMS or phone OTP is required.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Ration Card Number:</label>
                    <div className="relative">
                      <CreditCard className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input type="text" value={rationCard} onChange={(e) => setRationCard(e.target.value)} required placeholder="Enter ration card number" className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none" />
                    </div>
                  </div>

                  {faceRecoveryStep === 'verify' ? (
                    <>
                      <div className="rounded-2xl border border-slate-700 bg-slate-950 p-3">
                        {cameraActive ? (
                          <video ref={videoRef} autoPlay muted playsInline className="w-full max-h-72 rounded-xl object-cover" style={{ transform: 'scaleX(-1)' }} />
                        ) : (
                          <div className="h-56 rounded-xl border border-dashed border-slate-700 flex flex-col items-center justify-center text-center">
                            <Camera className="w-10 h-10 text-emerald-400 mb-2" />
                            <p className="text-xs text-slate-300 font-semibold">Camera ready for Face Lock</p>
                            <p className="text-[11px] text-slate-500 mt-1">Allow camera access and look directly at the camera.</p>
                          </div>
                        )}
                      </div>

                      <div className="flex gap-2">
                        {!cameraActive ? (
                         <button
  type="button"
  onClick={() => {
    console.log("OPEN FACE LOCK CLICKED");
    startFaceCamera();
  }}
  disabled={loading}
  className="flex-1 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs px-3 py-2.5 rounded-xl"
>
  <Camera className="inline w-4 h-4 mr-1" />
  Open Face Lock
</button>
                        ) : (
                          <button type="button" onClick={handleFaceVerify} disabled={loading} className="flex-1 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs px-3 py-2.5 rounded-xl">
                            {loading ? 'Verifying Face...' : '🔐 Verify My Face'}
                          </button>
                        )}
                        {cameraActive && (
                          <button type="button" onClick={stopFaceCamera} className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs px-3 py-2.5 rounded-xl">Close</button>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="space-y-3">
                      <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">
                        <CheckCircle2 className="inline w-4 h-4 mr-1" /> Face verified. Create a new password below.
                      </div>
                      <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="New password" className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none" />
                      <input type="password" value={confirmNewPassword} onChange={(e) => setConfirmNewPassword(e.target.value)} placeholder="Confirm new password" className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none" />
                      <button
  type="button"
  onClick={() => {
    console.log("🔐 SET NEW PASSWORD CLICKED");
    console.log("faceResetToken:", faceResetToken);
    console.log("newPassword:", newPassword ? "entered" : "empty");
    console.log("confirmNewPassword:", confirmNewPassword ? "entered" : "empty");

    handleFaceResetPassword();
  }}
  disabled={loading}
  className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs py-3 rounded-xl"
>
  {loading ? 'Resetting Password...' : 'Set New Password'}
</button>
                    </div>
                  )}

                  {faceMessage && <div className="text-[11px] text-emerald-400 bg-emerald-500/10 p-2 rounded-lg border border-emerald-500/20"><CheckCircle2 className="inline w-3.5 h-3.5 mr-1" />{faceMessage}</div>}
                  <div className="text-right">
                    <button type="button" onClick={() => { setIsFaceRecoveryMode(false); setFaceRecoveryStep('verify'); setFaceDescriptor(null); setFaceResetToken(null); setFaceMessage(null); stopFaceCamera(); }} className="text-xs text-slate-400 hover:text-slate-200 underline">← Back to Password Login</button>
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Ration Card Number or Registered Mobile:</label>
                    <div className="relative">
                      <CreditCard className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input type="text" value={rationCard} onChange={(e) => setRationCard(e.target.value)} required placeholder="Enter ration card number" className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none" />
                    </div>
                  </div>

                  {isRegister && (
                    <>
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">Head of Family Name:</label>
                        <input type="text" value={headOfFamily} onChange={(e) => setHeadOfFamily(e.target.value)} required placeholder="Enter head of family name" className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none" />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div><label className="block text-xs font-semibold text-slate-300 mb-1">Father / Husband Name:</label><input type="text" value={fatherName} onChange={(e) => setFatherName(e.target.value)} placeholder="Enter name" className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none" /></div>
                        <div><label className="block text-xs font-semibold text-slate-300 mb-1">Mother Name / Wife Name:</label><input type="text" value={motherName} onChange={(e) => setMotherName(e.target.value)} placeholder="Enter name" className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none" /></div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div><label className="block text-xs font-semibold text-slate-300 mb-1">Card Category:</label><select value={category} onChange={(e) => setCategory(e.target.value)} required className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"><option value="BPL">BPL</option><option value="AAY">AAY</option><option value="PHH">PHH</option><option value="APL">APL</option></select></div>
                        <div><label className="block text-xs font-semibold text-slate-300 mb-1">Family Members Count:</label><input type="number" value={familyMembersCount} onChange={(e) => setFamilyMembersCount(Number(e.target.value) || 1)} min={1} max={15} required className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none" /></div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div><label className="block text-xs font-semibold text-slate-300 mb-1">Aadhaar Last 4 Digits:</label><input type="text" value={aadhaarLast4} onChange={(e) => setAadhaarLast4(e.target.value.replace(/\D/g, '').slice(0, 4))} maxLength={4} required placeholder="4321" className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none" /></div>
                        <div><label className="block text-xs font-semibold text-slate-300 mb-1">District:</label><input type="text" value={district} onChange={(e) => setDistrict(e.target.value)} required className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none" /></div>
                      </div>
                      <div><label className="block text-xs font-semibold text-slate-300 mb-1">Residing Address:</label><input type="text" value={address} onChange={(e) => setAddress(e.target.value)} required placeholder="Enter address" className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none" /></div>
                      <div><label className="block text-xs font-semibold text-slate-300 mb-1">Assigned FPS Shop:</label><select value={assignedShopId} onChange={(e) => setAssignedShopId(e.target.value ? Number(e.target.value) : '')} required disabled={shopsLoading} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"><option value="">{shopsLoading ? 'Loading FPS shops...' : 'Select your assigned FPS'}</option>{shops.map((shop) => <option key={shop.id} value={shop.id}>{shop.fps_id} — {shop.shop_name} — {shop.district || 'District unavailable'}</option>)}</select>{shopsError && <div className="mt-2 text-[11px] text-amber-400">{shopsError}</div>}</div>
                      <div><label className="block text-xs font-semibold text-slate-300 mb-1">Registered Mobile Number:</label><div className="relative"><Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" /><input type="text" value={mobileNumber} onChange={(e) => setMobileNumber(e.target.value.replace(/\D/g, '').slice(0, 10))} required maxLength={10} placeholder="10-digit mobile number" className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-slate-100 focus:outline-none" /></div></div>

                      <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 space-y-3">
                        <div><div className="flex items-center gap-2 text-emerald-400 font-bold text-xs"><ScanFace className="w-4 h-4" /> Face Lock Enrollment</div><p className="text-[11px] text-slate-500 mt-1">Capture your face once so it can be used for secure password recovery later.</p></div>
                        {cameraActive ? <video ref={videoRef} autoPlay muted playsInline className="w-full max-h-64 rounded-xl object-cover" style={{ transform: 'scaleX(-1)' }} /> : <div className="h-40 rounded-xl border border-dashed border-slate-700 flex items-center justify-center text-center"><span className="text-[11px] text-slate-500">Camera preview will appear here</span></div>}
                        <div className="flex gap-2">
                          {!cameraActive ? <button type="button" onClick={startFaceCamera} disabled={loading} className="flex-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-100 font-bold text-xs py-2.5 rounded-xl"><Camera className="inline w-4 h-4 mr-1" /> Open Camera</button> : <button type="button" onClick={handleCaptureRegistrationFace} disabled={loading} className="flex-1 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs py-2.5 rounded-xl">{loading ? 'Capturing...' : 'Capture Face'}</button>}
                          {cameraActive && <button type="button" onClick={stopFaceCamera} className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs px-3 rounded-xl">Close</button>}
                        </div>
                        {faceDescriptor && <div className="text-[11px] text-emerald-400"><CheckCircle2 className="inline w-3.5 h-3.5 mr-1" /> Face Lock enrolled and ready.</div>}
                      </div>
                    </>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Password:</label>
                    <div className="relative"><Key className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" /><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="••••••••" className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-slate-100 focus:outline-none" /></div>
                  </div>

                  {!isRegister && <div className="text-right"><button type="button" onClick={handleStartFaceRecovery} className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold transition">🔐 Forgot Password? Use Face Lock</button></div>}
                </>
              )}
            </>
          )}

         {activeRole === 'dealer' && (
  <>
    {isRegister && (
      <>
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">
            FPS License ID:
          </label>

          <div className="flex gap-2">
            <input
              type="text"
              value={fpsId}
              onChange={(e) => {
                setFpsId(e.target.value);
                setDealerShopName('');
                setDealerDistrict('');
                setDealerShopAddress('');
                setErrorMessage(null);
              }}
              required
              placeholder="e.g. 4786/1"
              className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
            />

            <button
              type="button"
              disabled={shopsLoading}
              onClick={async () => {
                if (!fpsId.trim()) {
                  setErrorMessage('Please enter an FPS License ID.');
                  return;
                }

                setShopsLoading(true);
                setErrorMessage(null);

                try {
                  const response = await api.get('/admin/shops', {
  params: {
    fps_id: fpsId.trim()
  }
});

const shops = Array.isArray(response.data)
  ? response.data
  : [];

const shop = shops[0];

if (!shop) {
  setDealerShopName('');
  setDealerDistrict('');
  setDealerShopAddress('');

  setErrorMessage(
    `FPS '${fpsId.trim()}' was not found. Please enter a valid registered FPS ID.`
  );

  return;
}

setDealerShopName(
  shop.shop_name || 'Registered FPS Shop'
);

setDealerDistrict(
  shop.district || 'Karnataka'
);

setDealerShopAddress(
  shop.address || 'Address not available'
);

setErrorMessage(null);
                  if (!shop) {
                    setDealerShopName('');
                    setDealerDistrict('');
                    setDealerShopAddress('');

                    setErrorMessage(
                      `FPS '${fpsId.trim()}' was not found. Please enter a valid registered FPS ID.`
                    );

                    return;
                  }

                  setDealerShopName(
                    shop.shop_name || 'Registered FPS Shop'
                  );
                  setDealerDistrict(
                    shop.district || 'Karnataka'
                  );
                  setDealerShopAddress(
                    shop.address || 'Address not available'
                  );
                  setErrorMessage(null);

                } catch (error: any) {
                  console.error('FPS lookup failed:', error);

                  setErrorMessage(
                    error?.response?.data?.detail ||
                    'Unable to find this FPS. Please try again.'
                  );
                } finally {
                  setShopsLoading(false);
                }
              }}
              className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition whitespace-nowrap"
            >
              {shopsLoading ? 'Loading...' : 'Find FPS'}
            </button>
          </div>
        </div>

        {dealerShopName && (
          <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-1 text-xs">
            <div className="flex items-center gap-2 text-emerald-400 font-bold mb-2">
              <CheckCircle2 className="w-4 h-4" />
              FPS Found
            </div>

            <div>
              <span className="text-slate-500">Shop:</span>{' '}
              <span className="text-slate-100 font-semibold">
                {dealerShopName}
              </span>
            </div>

            <div>
              <span className="text-slate-500">District:</span>{' '}
              <span className="text-slate-200">
                {dealerDistrict || 'Not available'}
              </span>
            </div>

            <div>
              <span className="text-slate-500">Address:</span>{' '}
              <span className="text-slate-200">
                {dealerShopAddress || 'Address not available'}
              </span>
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">
            Dealer Code:
          </label>

          <input
            type="text"
            value={dealerCode}
            onChange={(e) => setDealerCode(e.target.value)}
            required
            placeholder="e.g. DLR001"
            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">
            Dealer Name:
          </label>

          <input
            type="text"
            value={dealerName}
            onChange={(e) => setDealerName(e.target.value)}
            required
            placeholder="Enter dealer name"
            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">
            Registered Mobile Number:
          </label>

          <div className="relative">
            <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />

            <input
              type="text"
              value={mobileNumber}
              onChange={(e) =>
                setMobileNumber(
                  e.target.value.replace(/\D/g, '').slice(0, 10)
                )
              }
              required
              maxLength={10}
              placeholder="10-digit mobile number"
              className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-slate-100 focus:outline-none"
            />
          </div>
        </div>
      </>
    )}

    {!isRegister && (
      <div>
        <label className="block text-xs font-semibold text-slate-300 mb-1">
          Dealer Code / FPS ID / Mobile:
        </label>

        <input
          type="text"
          value={dealerCode}
          onChange={(e) => setDealerCode(e.target.value)}
          required
          placeholder="e.g. DLR001 or 4786/1"
          className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
        />
      </div>
    )}

    <div>
      <label className="block text-xs font-semibold text-slate-300 mb-1">
        Password:
      </label>

      <div className="relative">
        <Key className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />

        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          placeholder="••••••••"
          className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-slate-100 focus:outline-none"
        />
      </div>
    </div>
  </>
)}

  {activeRole === 'admin' && (
  <>
    <div>
      <label className="block text-xs font-semibold text-slate-300 mb-1">
        Officer Code:
      </label>

      <input
        type="text"
        value={officerCode}
        onChange={(e) => setOfficerCode(e.target.value)}
        required
        placeholder="e.g. DSO-VIJ-001"
        className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
      />
    </div>

    <div>
      <label className="block text-xs font-semibold text-slate-300 mb-1">
        Official Email:
      </label>

      <input
        type="email"
        value={officialEmail}
        onChange={(e) => setOfficialEmail(e.target.value)}
        required
        placeholder="officer@karnataka.gov.in"
        className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
      />
    </div>

    {isRegister && (
      <>
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">
            Jurisdiction District:
          </label>

          <select
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            required
            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
          >
            {[
              'Vijayapura',
              'Bagalkote',
              'Belagavi',
              'Ballari',
              'Bidar',
              'Dharwad',
              'Gadag',
              'Hassan',
              'Haveri',
              'Kalaburagi',
              'Koppal',
              'Raichur',
              'Shivamogga',
              'Tumakuru',
              'Udupi',
              'Uttara Kannada',
              'Mysuru',
              'Mandya',
              'Chitradurga',
              'Kolar',
              'Kodagu',
              'Yadgir',
              'Vijayanagara'
            ].map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">
            Officer Name:
          </label>

          <input
            type="text"
            value={officerName}
            onChange={(e) => setOfficerName(e.target.value)}
            required
            placeholder="Enter officer name"
            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
          />
        </div>
      </>
    )}

    <div>
      <label className="block text-xs font-semibold text-slate-300 mb-1">
        Password:
      </label>

      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
        placeholder="••••••••"
        className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:outline-none"
      />
    </div>
  </>
)}

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className={`w-full font-bold text-sm py-3 rounded-xl transition disabled:opacity-50 ${
                activeRole === 'beneficiary'
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                  : activeRole === 'dealer'
                    ? 'bg-amber-600 hover:bg-amber-500 text-white'
                    : 'bg-sky-600 hover:bg-sky-500 text-white'
              }`}
            >
              {loading
                ? 'Please wait...'
                : isRegister
                  ? `Register ${
                      activeRole === 'admin'
                        ? 'Officer'
                        : activeRole === 'dealer'
                          ? 'Dealer'
                          : 'Beneficiary'
                    }`
                  : 'Sign In'}
            </button>
          </div>

          <div className="text-center pt-1">
            <button
              type="button"
              onClick={toggleRegister}
              className="text-xs text-slate-400 hover:text-slate-200 transition"
            >
              {isRegister
                ? 'Already have an account? Sign in'
                : `New ${
                    activeRole === 'admin'
                      ? 'Officer'
                      : activeRole === 'dealer'
                        ? 'Dealer'
                        : 'Beneficiary'
                  }? Create an account`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};