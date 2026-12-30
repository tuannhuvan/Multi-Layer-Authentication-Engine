import React, { Suspense } from 'react';
import { AuthShieldProvider, useAuthShield } from './context/AuthShieldContext';
import { AppShellLayout } from './layouts/AppShellLayout';
import { PageHeader } from './components/common/PageHeader';
import { TableSkeleton } from './components/common/StateFeedback';
import { LoginPage } from './workspaces/auth/LoginPage';

const AkademiHeroDashboard = React.lazy(() =>
  import('./components/common/AkademiHeroDashboard').then((m) => ({ default: m.AkademiHeroDashboard }))
);
const UserProfileView = React.lazy(() =>
  import('./components/common/UserProfileView').then((m) => ({ default: m.UserProfileView }))
);
const AuthPortalZone = React.lazy(() =>
  import('./workspaces/auth/AuthPortalZone').then((m) => ({ default: m.AuthPortalZone }))
);
const AdminWorkspace = React.lazy(() =>
  import('./workspaces/admin/AdminWorkspace').then((m) => ({ default: m.AdminWorkspace }))
);
const BoardWorkspace = React.lazy(() =>
  import('./workspaces/board/BoardWorkspace').then((m) => ({ default: m.BoardWorkspace }))
);
const TeacherWorkspace = React.lazy(() =>
  import('./workspaces/teacher/TeacherWorkspace').then((m) => ({ default: m.TeacherWorkspace }))
);
const StudentWorkspace = React.lazy(() =>
  import('./workspaces/student/StudentWorkspace').then((m) => ({ default: m.StudentWorkspace }))
);

const WorkspaceRouteOutlet: React.FC = () => {
  const ctx = useAuthShield();

  if (!ctx.isAuthenticated) {
    return <LoginPage onLoginSuccess={ctx.handleLoginSuccess} />;
  }

  const zoneLabel =
    ctx.session.active_scope === 'ADMIN'
      ? 'Quản trị Hệ thống'
      : ctx.session.active_scope === 'BOARD'
        ? 'Ban Giám hiệu'
        : ctx.session.active_scope === 'TEACHER'
          ? 'Giáo viên'
          : ctx.isParentPortal
            ? 'Phụ huynh Học sinh'
            : 'Học sinh';

  return (
    <AppShellLayout>
      <Suspense fallback={<TableSkeleton rows={5} />}>
        {ctx.viewMode === 'USER_PROFILE' ? (
          <UserProfileView session={ctx.session} onBackHome={ctx.closeProfileView} />
        ) : ctx.viewMode === 'AKADEMI_DASHBOARD' ? (
          <AkademiHeroDashboard
            onNavigateScreen={ctx.navigateToScreen}
            onNotify={ctx.notifySuccess}
          />
        ) : (
          <div className="space-y-6">
            <PageHeader screen={ctx.currentScreenDef} zoneLabel={zoneLabel} />

            {ctx.currentScreenDef.zone === 'AUTH' && (
              <AuthPortalZone
                activeScreen={ctx.activeScreen}
                session={ctx.session}
                isSubmitting={ctx.isSubmitting}
                onSelectScreen={ctx.navigateToScreen}
                onLoginSuccess={(u) => void ctx.handleSelectPresetAccount(u)}
                onSwitchWorkspace={(ws) => void ctx.handleSwitchWorkspace(ws)}
                onTriggerLockout423={() => void ctx.handleTriggerLockoutDemo()}
                onOpenStepUpModal={ctx.openStepUpModal}
                onNotify={ctx.notifySuccess}
              />
            )}

            {ctx.currentScreenDef.zone === 'ADMIN' && (
              <AdminWorkspace
                activeScreen={ctx.activeScreen}
                session={ctx.session}
                wormLogs={ctx.wormLogs}
                wormChainValid={ctx.wormChainValid}
                isSubmitting={ctx.isSubmitting}
                onVerifyWormChain={() => void ctx.handleVerifyWormChainLive()}
                onRequireStepUpS3={(label, cb) => ctx.openStepUpModal('S3', label, cb)}
                onNotify={ctx.notifySuccess}
              />
            )}

            {ctx.currentScreenDef.zone === 'BOARD' && (
              <BoardWorkspace
                activeScreen={ctx.activeScreen}
                session={ctx.session}
                appeals={ctx.appeals}
                isSubmitting={ctx.isSubmitting}
                onApproveAppealChecker={ctx.requestApproveAppealChecker}
                onRequireStepUpS3={(label, cb) => ctx.openStepUpModal('S3', label, cb)}
                onNotify={ctx.notifySuccess}
              />
            )}

            {ctx.currentScreenDef.zone === 'TEACHER' && (
              <TeacherWorkspace
                activeScreen={ctx.activeScreen}
                session={ctx.session}
                selectedClassId={ctx.selectedClassId}
                students={ctx.students}
                appeals={ctx.appeals}
                sheetLockedS3={ctx.sheetLockedS3}
                isSubmitting={ctx.isSubmitting}
                onSelectClass={(cls) => void ctx.handleSelectTeacherClass(cls)}
                onUpdateStudentGrade={(code, tx1, tx2, ex, mid, fin) =>
                  void ctx.handleUpdateStudentGrade(code, tx1, tx2, ex, mid, fin)
                }
                onLockGradeSheetS3={ctx.requestLockGradeSheetS3}
                onCreateMakerAppeal={ctx.handleCreateMakerAppeal}
                onNotify={ctx.notifySuccess}
              />
            )}

            {ctx.currentScreenDef.zone === 'STUDENT' && (
              <StudentWorkspace
                activeScreen={ctx.activeScreen}
                session={ctx.session}
                attemptsUsed={ctx.attemptsUsed}
                maxAttempts={3}
                tuitionPaid={ctx.tuitionPaid}
                isSubmitting={ctx.isSubmitting}
                onSubmitAssignment={() => void ctx.handleSubmitStudentAssignment()}
                onPayTuitionVnpay={ctx.requestPayTuitionVnpay}
                onTestStudentIdorViolation={() => void ctx.handleTestStudentIdorViolation()}
                onRequireStepUpS2={(label, cb) => ctx.openStepUpModal('S2', label, cb)}
                onNotify={ctx.notifySuccess}
              />
            )}
          </div>
        )}
      </Suspense>
    </AppShellLayout>
  );
};

export const App: React.FC = () => (
  <AuthShieldProvider>
    <WorkspaceRouteOutlet />
  </AuthShieldProvider>
);

export default App;
