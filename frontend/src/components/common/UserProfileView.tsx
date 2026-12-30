import React, { useEffect, useState } from 'react';
import {
  Calendar,
  CreditCard,
  FileText,
  MapPin,
  Phone,
  Shield,
  User,
} from 'lucide-react';
import { callMockerApi, UserSession } from '../../services/api';
import { StatusPill } from './StatusPill';

interface UserProfileViewProps {
  session: UserSession;
  onBackHome: () => void;
}

interface MaskedProfilePayload {
  code: string;
  dob: string;
  gender: string;
  masked_address: string;
  masked_telephone: string;
  masked_identity_number: string;
  date_issue: string;
  place_issue: string;
  program: string;
  campus: string;
  badges: string[];
}

/**
 * SEC-05: ND-13/2023/ND-CP Compliant Profile View.
 * Never embeds raw 12-digit citizen IDs (CCCD), full phone numbers, or home street addresses of users in the JS bundle.
 * Fetches only the authenticated user's masked profile via /api/auth/me/profile.
 */
export const UserProfileView: React.FC<UserProfileViewProps> = ({
  session,
  onBackHome,
}) => {
  const [showDecisions, setShowDecisions] = useState(false);
  const [remoteProfile, setRemoteProfile] = useState<MaskedProfilePayload | null>(null);

  useEffect(() => {
    let mounted = true;
    if (session.access_token) {
      callMockerApi<MaskedProfilePayload>('/api/auth/me/profile', session).then((res) => {
        if (mounted && res.ok && res.data && res.data.masked_identity_number) {
          setRemoteProfile(res.data);
        }
      });
    }
    return () => {
      mounted = false;
    };
  }, [session]);

  const displayName = session.full_name.split('(')[0].trim();
  const maskedVneid = session.vneid_identifier.replace(/^VNEID-/, '');
  const code = remoteProfile?.code || session.linked_student_code || session.active_scope;
  const dob = remoteProfile?.dob || 'Đã xác thực qua VNeID L2';
  const gender = remoteProfile?.gender || 'Đã xác thực';
  const maskedAddress = remoteProfile?.masked_address || '***, Thành phố Hà Nội (Đã ẩn số nhà theo NĐ 13/2023/NĐ-CP)';
  const maskedPhone = remoteProfile?.masked_telephone || session.phone_number || '***';
  const maskedIdentity = remoteProfile?.masked_identity_number || maskedVneid || '0010****0000';
  const dateIssue = remoteProfile?.date_issue || 'Đã đối chiếu CSDL Quốc gia';
  const placeIssue = remoteProfile?.place_issue || 'Cục Cảnh sát QLHC về TTXH';
  const program =
    remoteProfile?.program ||
    (session.assigned_classes.length > 0
      ? `Phạm vi lớp: ${session.assigned_classes.join(', ')} · Ngữ cảnh ${session.active_scope}`
      : `Ngữ cảnh điều hành ${session.active_scope}`);
  const campus = remoteProfile?.campus || 'AuthShield-LMS Hà Nội';
  const badges = remoteProfile?.badges?.length
    ? remoteProfile.badges
    : [session.active_scope, `ACR-${session.current_acr}`, 'NĐ13-Masked'];

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 text-xs">
        <button
          type="button"
          onClick={onBackHome}
          className="font-medium text-[#2563EB] hover:underline"
        >
          Trang chính
        </button>
        <span className="text-slate-400">/</span>
        <span className="font-semibold text-slate-700">{campus}</span>
      </div>

      <div className="edu-card p-6 sm:p-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-center">
          <div className="lg:col-span-5 flex flex-col sm:flex-row items-center sm:items-start gap-5 lg:border-r lg:border-slate-200 lg:pr-6">
            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border border-[#DCE7F5] bg-[#EFF6FF] text-2xl font-bold text-[#2563EB]">
              {displayName.slice(0, 2).toUpperCase()}
            </div>

            <div className="text-center sm:text-left min-w-0">
              <h2 className="text-xl font-bold tracking-tight text-slate-900">{displayName}</h2>
              <div className="mt-1 font-mono text-sm font-semibold text-[#2563EB]">{code}</div>

              <div className="mt-3 flex flex-wrap justify-center sm:justify-start gap-1.5">
                <StatusPill tone="primary">{badges[0] || session.active_scope}</StatusPill>
                <StatusPill tone="success">{badges[1] || 'Verified'}</StatusPill>
                <StatusPill tone="neutral">{badges[2] || 'TCVN-L3'}</StatusPill>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-slate-600">{program}</p>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-x-8">
            <div className="divide-y divide-slate-100">
              <div className="flex items-start gap-3 py-3">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7]" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">Ngày sinh</div>
                  <div className="mt-0.5 font-mono text-xs text-slate-500">{dob}</div>
                </div>
              </div>

              <div className="flex items-start gap-3 py-3">
                <User className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7]" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">Giới tính</div>
                  <div className="mt-0.5 text-xs text-slate-500">{gender}</div>
                </div>
              </div>

              <div className="flex items-start gap-3 py-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7]" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">Địa chỉ liên hệ (Đã che NĐ 13/2023)</div>
                  <div className="mt-0.5 text-xs leading-relaxed text-slate-500">{maskedAddress}</div>
                </div>
              </div>

              <div className="flex items-start gap-3 py-3">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7]" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">Số điện thoại (Masked)</div>
                  <div className="mt-0.5 font-mono text-xs text-slate-500">{maskedPhone}</div>
                </div>
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              <div className="flex items-start gap-3 py-3">
                <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7]" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">Số CCCD / Định danh (Masked)</div>
                  <div className="mt-0.5 font-mono text-xs text-slate-500">{maskedIdentity}</div>
                </div>
              </div>

              <div className="flex items-start gap-3 py-3">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7]" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">Ngày cấp</div>
                  <div className="mt-0.5 font-mono text-xs text-slate-500">{dateIssue}</div>
                </div>
              </div>

              <div className="flex items-start gap-3 py-3">
                <Shield className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7]" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">Nơi cấp</div>
                  <div className="mt-0.5 text-xs leading-relaxed text-slate-500">{placeIssue}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div>
        <button
          type="button"
          onClick={() => setShowDecisions((v) => !v)}
          className="inline-flex items-center gap-2 rounded-xl border border-[#BFDBFE] bg-white px-4 py-2 text-xs font-semibold text-[#2563EB] transition hover:bg-[#EFF6FF]"
        >
          <FileText className="h-4 w-4" />
          <span>{showDecisions ? 'Ẩn Quyết định liên quan' : 'Xem Quyết định & Phân công liên quan'}</span>
        </button>

        {showDecisions && (
          <div className="mt-3 overflow-hidden edu-card">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F4F8FD] text-slate-600 border-b border-[#DCE7F5]">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Số Quyết định</th>
                    <th className="px-4 py-2.5 font-semibold">Ngày ký</th>
                    <th className="px-4 py-2.5 font-semibold">Nội dung</th>
                    <th className="px-4 py-2.5 font-semibold">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr className="hover:bg-[#F8FBFF]">
                    <td className="px-4 py-2.5 font-mono font-semibold text-[#2563EB]">QĐ-2026-014</td>
                    <td className="px-4 py-2.5 font-mono text-slate-500">05/09/2026</td>
                    <td className="px-4 py-2.5 text-slate-700">
                      Quyết định xác nhận phạm vi truy cập Zero Trust cho tài khoản {session.username}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusPill tone="success">Hiệu lực</StatusPill>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
