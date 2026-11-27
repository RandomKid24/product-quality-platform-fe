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
import { NewExpense } from '@/pages/NewExpense'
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
import { Salaries } from '@/pages/Salaries'
import { Dsr } from '@/pages/Dsr'
import { DsrLog } from '@/pages/DsrLog'
import { Login } from '@/pages/Login'
import { NotFound } from '@/pages/NotFound'
import { Notifications } from '@/pages/Notifications'
import { Profile } from '@/pages/Profile'
import { RouteError } from '@/pages/RouteError'
import { TicketDetail } from '@/pages/TicketDetail'
import { EditTicket, NewTicket } from '@/pages/TicketForm'
import { Tickets } from '@/pages/Tickets'
import { AppUsers } from '@/pages/AppUsers'
import { AppUserDetail } from '@/pages/AppUserDetail'
import { CardPage, Cards } from '@/pages/Cards'
import { ScanQuality } from '@/pages/ScanQuality'
import { EmailSettings } from '@/pages/EmailSettings'
import { Servers } from '@/pages/Servers'
import { PlatformOnly } from '@/platform/parts'
import { RequireAuth } from './RequireAuth'

export const routes: RouteObject[] = [
  {
    errorElement: <RouteError />,
    children: [
      { path: '/login', element: <Login /> },
      {
        element: <RequireAuth />,
        children: [
          { path: '/costing/:id/quote', element: <ClientQuote /> },
          {
            element: <AuthedShell />,
            children: [
              {
                // Errors inside a page keep the shell around them.
                errorElement: <RouteError />,
                children: [
                  { path: '/', element: <Navigate to="/tickets" replace /> },
                  { path: '/home', element: <Home /> },
                  { path: '/profile', element: <Profile /> },
                  { path: '/notifications', element: <Notifications /> },
                  { path: '/attendance', element: <Attendance /> },
                  { path: '/attendance/corrections', element: <AttendanceCorrections /> },
                  { path: '/attendance/team', element: <AttendanceTeam /> },
                  { path: '/attendance/timesheet', element: <Timesheet /> },
                  { path: '/attendance/timesheet/:userId', element: <TimesheetPerson /> },
                  { path: '/payroll', element: <PayRuns /> },
                  { path: '/payroll/preview', element: <PayPreview /> },
                  { path: '/payroll/runs/:id', element: <PayRun /> },
                  { path: '/payroll/payslips/:id', element: <PayslipPage /> },
                  { path: '/payroll/me', element: <MyPayslips /> },
                  { path: '/payroll/me/:id', element: <PayslipPage own /> },
                  { path: '/payroll/holidays', element: <Holidays /> },
                  { path: '/payroll/profiles', element: <Salaries /> },
                  { path: '/dsr', element: <Dsr /> },
                  { path: '/dsr/log', element: <DsrLog /> },
                  { path: '/leave', element: <Leave /> },
                  { path: '/leave/approvals', element: <LeaveApprovals /> },
                  { path: '/leave/calendar', element: <LeaveCalendar /> },
                  { path: '/leave/policies', element: <LeavePolicies /> },
                  { path: '/expenses', element: <Expenses /> },
                  { path: '/expenses/new', element: <NewExpense /> },
                  { path: '/expenses/:id', element: <ExpenseDetail /> },
                  {
                    element: <PlatformOnly />,
                    children: [
                      { path: '/app-users', element: <AppUsers /> },
                      { path: '/app-users/cards', element: <Cards /> },
                      { path: '/app-users/cards/:id', element: <CardPage /> },
                      { path: '/app-users/scan-quality', element: <ScanQuality /> },
                      { path: '/app-users/:id', element: <AppUserDetail /> },
                      { path: '/settings/email', element: <EmailSettings /> },
                    ],
                  },
                  { path: '/servers', element: <Servers /> },
                  { path: '/errors', element: <Errors /> },
                  { path: '/errors/:id', element: <ErrorDetail /> },
                  { path: '/tickets', element: <Tickets /> },
                  { path: '/automation', element: <Rules /> },
                  { path: '/automation/new', element: <NewRule /> },
                  { path: '/automation/:id/edit', element: <EditRule /> },
                  { path: '/leads', element: <Leads /> },
                  { path: '/leads/new', element: <NewLead /> },
                  { path: '/leads/website', element: <WebsiteLeads /> },
                  { path: '/leads/:id', element: <LeadDetail /> },
                  { path: '/costing', element: <Costing /> },
                  { path: '/costing/new', element: <NewEstimate /> },
                  { path: '/costing/:id', element: <EditEstimate /> },
                  { path: '/products', element: <Products /> },
                  { path: '/products/new', element: <NewProduct /> },
                  { path: '/products/:id', element: <ProductDetail /> },
                  { path: '/products/:id/edit', element: <EditProduct /> },
                  { path: '/products/:id/project', element: <ProductProject /> },
                  { path: '/products/:id/dashboard', element: <ProductDashboard /> },
                  { path: '/products/:id/access', element: <ProductAccess /> },
                  { path: '/products/:id/keys', element: <ProductKeys /> },
                  { path: '/projects', element: <Projects /> },
                  { path: '/summary', element: <Summary /> },
                  { path: '/audit', element: <Audit /> },
                  { path: '/reports', element: <Reports /> },
                  { path: '/reports/:key', element: <ReportPage /> },
                  { path: '/team', element: <Team /> },
                  { path: '/team/new', element: <NewMember /> },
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
