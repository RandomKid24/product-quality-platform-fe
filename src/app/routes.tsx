import { Navigate, type RouteObject } from 'react-router'
import { AuthedShell } from '@/layout/AuthedShell'
import { Board } from '@/pages/Board'
import { ErrorDetail } from '@/pages/ErrorDetail'
import { ClientQuote } from '@/pages/ClientQuote'
import { Costing } from '@/pages/Costing'
import { CustomerSuccess } from '@/pages/CustomerSuccess'
import { EditEstimate, NewEstimate } from '@/pages/EstimateForm'
import { Errors } from '@/pages/Errors'
import { LeadDetail } from '@/pages/LeadDetail'
import { Leads } from '@/pages/Leads'
import { NewLead } from '@/pages/NewLead'
import { WebsiteLeads } from '@/pages/WebsiteLeads'
import { NewSurvey } from '@/pages/NewSurvey'
import { EditRule, NewRule } from '@/pages/RuleForm'
import { Rules } from '@/pages/Rules'
import { SurveyDetail } from '@/pages/SurveyDetail'
import { Surveys } from '@/pages/Surveys'
import { MemberDetail } from '@/pages/MemberDetail'
import { EditMember, NewMember } from '@/pages/MemberForm'
import { Team } from '@/pages/Team'
import { ReportPage } from '@/pages/ReportPage'
import { Reports } from '@/pages/Reports'
import { ProductDetail } from '@/pages/ProductDetail'
import { Products } from '@/pages/Products'
import { Audit } from '@/pages/Audit'
import { EditProduct, NewProduct } from '@/pages/ProductForm'
import { ProductAccess } from '@/pages/ProductAccess'
import { ProductDashboard } from '@/pages/ProductDashboard'
import { ProductKeys } from '@/pages/ProductKeys'
import { ProductProject } from '@/pages/ProductProject'
import { Projects } from '@/pages/Projects'
import { Summary } from '@/pages/Summary'
import { ExpenseDetail } from '@/pages/ExpenseDetail'
import { Expenses } from '@/pages/Expenses'
import { Home } from '@/pages/Home'
import { Leave } from '@/pages/Leave'
import { LeaveApprovals } from '@/pages/LeaveApprovals'
import { LeaveCalendar } from '@/pages/LeaveCalendar'
import { LeavePolicies } from '@/pages/LeavePolicies'
import { Attendance } from '@/pages/Attendance'
import { AttendanceCorrections } from '@/pages/AttendanceCorrections'
import { AttendanceTeam } from '@/pages/AttendanceTeam'
import { Timesheet, TimesheetPerson } from '@/pages/Timesheet'
import { PayRun, PayRuns } from '@/pages/PayRuns'
import { PayPreview } from '@/pages/PayPreview'
import { MyPayslips, PayslipPage } from '@/pages/Payslips'
import { Holidays } from '@/pages/Holidays'
import { Reminders } from '@/pages/Reminders'
import { SocketTest } from '@/pages/SocketTest'
import { Salaries } from '@/pages/Salaries'
import { Dsr } from '@/pages/Dsr'
import { DsrLog } from '@/pages/DsrLog'
import { Login } from '@/pages/Login'
import { NotFound } from '@/pages/NotFound'
import { Notifications } from '@/pages/Notifications'
import { Profile } from '@/pages/Profile'
import { SdkGuide } from '@/pages/SdkGuide'
import { ProductApiDocs } from '@/pages/ProductApiDocs'
import { ProductRules, ProductSurveys } from '@/pages/ProductTabs'
import { RouteError } from '@/pages/RouteError'
import { TicketDetail } from '@/pages/TicketDetail'
import { EditTicket, NewTicket } from '@/pages/TicketForm'
import { Tickets } from '@/pages/Tickets'
import { AppUsers } from '@/pages/AppUsers'
import { AppUserDetail } from '@/pages/AppUserDetail'
import { CardPage, Cards } from '@/pages/Cards'
import { ScanQuality } from '@/pages/ScanQuality'
import { EmailSettings } from '@/pages/EmailSettings'
import { Licences } from '@/pages/Licences'
import { Servers } from '@/pages/Servers'
import { PlatformOnly } from '@/platform/parts'
import { Allowed } from './Allowed'
import { RequireAuth } from './RequireAuth'

export const routes: RouteObject[] = [
  {
    errorElement: <RouteError />,
    children: [
      { path: '/login', element: <Login /> },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <Allowed need="manage_costing" message="Only people who manage cost estimates can open this." />,
            children: [{ path: '/costing/:id/quote', element: <ClientQuote /> }],
          },
          {
            element: <AuthedShell />,
            children: [
              {
                // Errors inside a page keep the shell around them.
                errorElement: <RouteError />,
                children: [
                  { path: '/', element: <Navigate to="/home" replace /> },
                  { path: '/home', element: <Home /> },
                  { path: '/profile', element: <Profile /> },
                  { path: '/profile/sdk-guide', element: <SdkGuide /> },
                  { path: '/notifications', element: <Notifications /> },
                  { path: '/reminders', element: <Reminders /> },
                  { path: '/socket-test', element: <SocketTest /> },
                  { path: '/attendance', element: <Attendance /> },
                  { path: '/attendance/corrections', element: <AttendanceCorrections /> },
                  {
                    element: <Allowed need="manage_attendance" message="Only people who manage attendance can open this." />,
                    children: [
                      { path: '/attendance/team', element: <AttendanceTeam /> },
                      { path: '/attendance/timesheet', element: <Timesheet /> },
                      { path: '/attendance/timesheet/:userId', element: <TimesheetPerson /> },
                    ],
                  },
                  {
                    element: <Allowed need="manage_payroll" message="Only people who manage payroll can open this." />,
                    children: [
                      { path: '/payroll', element: <PayRuns /> },
                      { path: '/payroll/preview', element: <PayPreview /> },
                      { path: '/payroll/runs/:id', element: <PayRun /> },
                      { path: '/payroll/payslips/:id', element: <PayslipPage /> },
                      { path: '/payroll/holidays', element: <Holidays /> },
                      { path: '/payroll/profiles', element: <Salaries /> },
                    ],
                  },
                  { path: '/payroll/me', element: <MyPayslips /> },
                  { path: '/payroll/me/:id', element: <PayslipPage own /> },
                  { path: '/dsr', element: <Dsr /> },
                  { path: '/dsr/log', element: <DsrLog /> },
                  { path: '/leave', element: <Leave /> },
                  {
                    element: <Allowed need="approve_leave" message="Only leave approvers can open this." />,
                    children: [
                      { path: '/leave/approvals', element: <LeaveApprovals /> },
                    ],
                  },
                  { path: '/leave/calendar', element: <LeaveCalendar /> },
                  {
                    element: <Allowed need="manage_leave_policies" message="Only people who manage leave types can open this." />,
                    children: [
                      { path: '/leave/policies', element: <LeavePolicies /> },
                    ],
                  },
                  {
                    element: <Allowed need="manage_expenses" message="Only people who manage expenses can open this." />,
                    children: [
                      { path: '/expenses', element: <Expenses /> },
                      { path: '/expenses/:id', element: <ExpenseDetail /> },
                    ],
                  },
                  {
                    element: <PlatformOnly />,
                    children: [
                      { path: '/app-users', element: <AppUsers /> },
                      { path: '/app-users/cards', element: <Cards /> },
                      { path: '/app-users/cards/:id', element: <CardPage /> },
                      { path: '/app-users/scan-quality', element: <ScanQuality /> },
                      { path: '/app-users/:id', element: <AppUserDetail /> },
                      { path: '/settings/email', element: <EmailSettings /> },
                      { path: '/licences', element: <Licences /> },
                    ],
                  },
                  {
                    element: <Allowed need="manage_servers" message="Only people who manage servers can open this." />,
                    children: [
                      { path: '/servers', element: <Servers /> },
                    ],
                  },
                  { path: '/errors', element: <Errors /> },
                  { path: '/errors/:id', element: <ErrorDetail /> },
                  { path: '/tickets', element: <Tickets /> },
                  { path: '/automation', element: <Rules /> },
                  { path: '/automation/new', element: <NewRule /> },
                  { path: '/automation/:id/edit', element: <EditRule /> },
                  {
                    element: <Allowed need="manage_leads" message="Only people who manage leads can open this." />,
                    children: [
                      { path: '/leads', element: <Leads /> },
                      { path: '/leads/new', element: <NewLead /> },
                      { path: '/leads/website', element: <WebsiteLeads /> },
                      { path: '/leads/:id', element: <LeadDetail /> },
                    ],
                  },
                  {
                    element: <Allowed need="manage_costing" message="Only people who manage cost estimates can open this." />,
                    children: [
                      { path: '/costing', element: <Costing /> },
                      { path: '/costing/new', element: <NewEstimate /> },
                      { path: '/costing/:id', element: <EditEstimate /> },
                    ],
                  },
                  { path: '/products', element: <Products /> },
                  {
                    element: <Allowed need="manage_products" message="Only people who manage products can add them." />,
                    children: [
                      { path: '/products/new', element: <NewProduct /> },
                    ],
                  },
                  { path: '/products/:id', element: <ProductDetail /> },
                  { path: '/products/:id/edit', element: <EditProduct /> },
                  { path: '/products/:id/project', element: <ProductProject /> },
                  { path: '/products/:id/surveys', element: <ProductSurveys /> },
                  { path: '/products/:id/automation', element: <ProductRules /> },
                  { path: '/products/:id/api-docs', element: <ProductApiDocs /> },
                  { path: '/products/:id/dashboard', element: <ProductDashboard /> },
                  { path: '/products/:id/access', element: <ProductAccess /> },
                  { path: '/products/:id/keys', element: <ProductKeys /> },
                  { path: '/projects', element: <Projects /> },
                  { path: '/summary', element: <Summary /> },
                  {
                    element: <Allowed need="view_audit_log" message="Only people who may view the audit log can open this." />,
                    children: [
                      { path: '/audit', element: <Audit /> },
                    ],
                  },
                  {
                    element: <Allowed need="view_reports" message="Only people who may view reports can open this." />,
                    children: [
                      { path: '/reports', element: <Reports /> },
                      { path: '/reports/:key', element: <ReportPage /> },
                    ],
                  },
                  { path: '/team', element: <Team /> },
                  {
                    element: <Allowed need="manage_team" message="Only people who manage the team can add members." />,
                    children: [
                      { path: '/team/new', element: <NewMember /> },
                    ],
                  },
                  { path: '/team/:id', element: <MemberDetail /> },
                  { path: '/team/:id/edit', element: <EditMember /> },
                  { path: '/surveys', element: <Surveys /> },
                  { path: '/surveys/new', element: <NewSurvey /> },
                  { path: '/surveys/:id', element: <SurveyDetail /> },
                  { path: '/customer-success', element: <CustomerSuccess /> },
                  { path: '/tickets/board', element: <Board /> },
                  { path: '/tickets/new', element: <NewTicket /> },
                  { path: '/tickets/:id', element: <TicketDetail /> },
                  { path: '/tickets/:id/edit', element: <EditTicket /> },
                ],
              },
            ],
          },
        ],
      },
      { path: '*', element: <NotFound /> },
    ],
  },
]
