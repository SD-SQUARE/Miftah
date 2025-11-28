
import React, { use, useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, useNavigate } from "react-router-dom";
import { Provider, useDispatch, useSelector } from "react-redux";
import { configureStore, createSlice, PayloadAction } from "@reduxjs/toolkit";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import axios, { AxiosResponse } from "axios";
import "antd/dist/reset.css";
import {
  Layout,
  Menu,
  Button,
  Drawer,
  Form,
  Input,
  Card,
  Table,
  Modal,
  Spin,
  message,
  Space,
  Typography,
  Avatar,
  Image,
} from "antd";
import { PlusOutlined, LogoutOutlined, EditOutlined, DeleteOutlined, ShareAltOutlined } from "@ant-design/icons";

const { Header, Sider, Content } = Layout;
const { Title, Paragraph } = Typography;

// ---------- Types ----------
type SecretMetadata = { id: string; name: string; createdAt: string; updatedAt?: string };
type Secret = SecretMetadata & { value?: string };
type CreateSecret = { name: string; value: string };

// ---------- Axios ----------
const api = axios.create({ baseURL: "http://localhost:5000/api/v1", withCredentials: true, headers: { "Content-Type": "application/json" } });

// ---------- Redux ----------
type AuthState = { userId: string | null };
const authSlice = createSlice({
  name: "auth",
  initialState: { userId: null } as AuthState,
  reducers: {
    setUser: (state, action: PayloadAction<string>) => { state.userId = action.payload; },
    clearUser: (state) => { state.userId = null;
        Cookies.remove("userId");
     },
  },
});
const { setUser, clearUser } = authSlice.actions;
const store = configureStore({ reducer: { auth: authSlice.reducer } });
type RootState = ReturnType<typeof store.getState>;

// ---------- React Query ----------
const queryClient = new QueryClient();

// ---------- API helpers ----------
const authApi = {
  signup: (body: { email: string; password: string }) => api.post("/auth/signup", body) as Promise<AxiosResponse<any>>,
  login: (body: { email: string; password: string }) => api.post("/auth/login", body) as Promise<AxiosResponse<any>>,
  logout: () => api.post("/auth/logout") as Promise<AxiosResponse<any>>,
  googleUrl: () => api.get("/auth/google/url") as Promise<AxiosResponse<{ url: string }>>,
};

const secretsApi = {
    get: (id: string) => api.get(`/secrets/${id}`) as Promise<AxiosResponse<Secret>>,
  list: () => api.get("/secrets") as Promise<AxiosResponse<SecretMetadata[]>>,
  create: (body: CreateSecret) => api.post("/secrets", body) as Promise<AxiosResponse<{ id: string }>>,
  update: (id: string, body: Partial<CreateSecret>) => api.put(`/secrets/${id}`, body) as Promise<AxiosResponse<any>>,
  remove: (id: string) => api.delete(`/secrets/${id}`) as Promise<AxiosResponse<any>>,
  share: (id: string, body: { expiresIn: number }) => api.post(`/secrets/${id}/share`, body) as Promise<AxiosResponse<{ url: string }>>,
};

import Cookies from "js-cookie";
function AuthLoader() {
  const dispatch = useDispatch();

  console.log(Cookies.get("userId"));
  useEffect(() => {
      console.log(Cookies.get("userId"));
      // Option 1: read userId from cookie (if not httpOnly)
      const userId = Cookies.get("userId");
      if (userId) {
        console.log(userId);
      dispatch(setUser(userId));
      return;
    }

    
  }, );

  return null;
}
// ---------- Login/Signup Drawer ----------
function AuthDrawer({ type, open, onClose }: { type: "login" | "signup"; open: boolean; onClose: () => void }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const mutation = useMutation({
    mutationFn: type === "login" ? authApi.login : authApi.signup,
    onSuccess: (res) => {
      if (type === "login") {
        const userId = Cookies.get("userId");
        if (userId) dispatch(setUser(userId));
        message.success("Logged in");
        navigate("/");
      } else {
        message.success("Account created. Please login.");
      }
      onClose();
    },
    onError: (err: any) => message.error(err?.response?.data?.message || "Error"),
  });

  return (
    <Drawer title={type === "login" ? "Login" : "Sign up"} open={open} onClose={onClose} width={360}>
      <Form
        layout="vertical"
        onFinish={(values) => mutation.mutate(values)}
      >
        {type === "signup" && <Form.Item name="name" label="Name" rules={[{ required: true }]}><Input /></Form.Item>}
        <Form.Item name="email" label="Email" rules={[{ required: true, type: "email" }]}><Input /></Form.Item>
        <Form.Item name="password" label="Password" rules={[{ required: true, min: 8 }]}><Input.Password /></Form.Item>
        <Form.Item>
          <Space>
            <Button type="primary" htmlType="submit" loading={mutation.isPending}>{type === "login" ? "Login" : "Sign up"}</Button>
            <Button type="link" onClick={() => authApi.googleUrl().then((res) => window.location.href = res.data.url)}>Google SSO</Button>
          </Space>
        </Form.Item>
      </Form>
    </Drawer>
  );
}

function SecretsTable() {
  const { data: secrets, isLoading } = useQuery<SecretMetadata[]>({ queryKey: ["secrets"], queryFn: async () => (await secretsApi.list()).data });
  const qc = useQueryClient();
  const [modal, setModal] = useState<{ open: boolean; secret?: SecretMetadata; type?: "edit" | "share" | "view" }>({ open: false });
  const [secretName, setSecretName] = useState("");
  const [secretValue, setSecretValue] = useState("");
  const [shareExp, setShareExp] = useState(300);

  // Mutations
  const createMut = useMutation({
    mutationFn: (body: CreateSecret) => secretsApi.create(body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["secrets"] }); message.success("Secret created"); },
  });
  const updateMut = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Partial<CreateSecret> }) => secretsApi.update(id, body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["secrets"] }); message.success("Secret updated"); },
  });
  const deleteMut = useMutation({
    mutationFn: secretsApi.remove,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["secrets"] }); message.success("Deleted"); },
  });
  const shareMut = useMutation({
    mutationFn: ({ id, expiresIn }: { id: string; expiresIn: number }) => secretsApi.share(id, { expiresIn }),
    onSuccess: (res) => { navigator.clipboard.writeText(res.data.url); message.success("Share URL copied"); },
  });

  if (isLoading) return <Spin style={{ margin: 48 }} />;

  const handleModalOk = async () => {
    if (modal.type === "edit") {
      if (modal.secret) {
        await updateMut.mutateAsync({ id: modal.secret.id, body: { name: secretName, value: secretValue } });
      } else {
        await createMut.mutateAsync({ name: secretName, value: secretValue });
      }
    } else if (modal.type === "share" && modal.secret) {
      await shareMut.mutateAsync({ id: modal.secret.id, expiresIn: shareExp });
    }
    setModal({ open: false });
    setSecretName("");
    setSecretValue("");
  };

  const columns = [
    { title: "Name", dataIndex: "name" },
    { title: "Created At", dataIndex: "createdAt" },
    { title: "Updated At", dataIndex: "updatedAt" },
    {
      title: "Actions",
      render: (_: any, record: SecretMetadata) => (
        <Space>
          <Button icon={<EditOutlined />} onClick={async () => {
            const res = await secretsApi.get(record.id);
            setSecretName(res.data.name);
            setSecretValue(res.data.value || "");
            setModal({ open: true, secret: record, type: "edit" });
          }}>Edit</Button>
          <Button icon={<DeleteOutlined />} danger onClick={() => deleteMut.mutate(record.id)}>Delete</Button>
          <Button icon={<ShareAltOutlined />} onClick={() => setModal({ open: true, secret: record, type: "share" })}>Share</Button>
          <Button onClick={async () => {
            const res = await secretsApi.get(record.id);
            setSecretName(res.data.name);
            setSecretValue(res.data.value || "");
            setModal({ open: true, secret: record, type: "view" });
          }}>View</Button>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <Button icon={<PlusOutlined />} type="primary" style={{ marginBottom: 12 }} onClick={() => setModal({ open: true, type: "edit" })}>Create Secret</Button>
      <Table rowKey="id" dataSource={secrets || []} columns={columns} />

      <Modal
        open={modal.open}
        onCancel={() => setModal({ open: false })}
        onOk={handleModalOk}
        title={modal.type === "edit" ? (modal.secret ? "Edit Secret" : "Create Secret") : modal.type === "share" ? "Share Secret" : "View Secret"}
      >
        {modal.type === "edit" && (
          <Form layout="vertical">
            <Form.Item label="Name"><Input value={secretName} onChange={(e) => setSecretName(e.target.value)} /></Form.Item>
            <Form.Item label="Value"><Input.TextArea rows={6} value={secretValue} onChange={(e) => setSecretValue(e.target.value)} /></Form.Item>
          </Form>
        )}
        {modal.type === "share" && (
          <Form layout="vertical">
            <Form.Item label="Expires in (seconds)">
              <Input type="number" value={shareExp} onChange={(e) => setShareExp(Number(e.target.value))} />
            </Form.Item>
            <Paragraph>Click OK to copy the share URL to clipboard.</Paragraph>
          </Form>
        )}
        {modal.type === "view" && (
          <>
            <Paragraph><strong>Name:</strong> {secretName}</Paragraph>
            <Paragraph><strong>Value:</strong></Paragraph>
            <Input.TextArea rows={6} value={secretValue} readOnly />
          </>
        )}
      </Modal>
    </div>
  );
}
// ---------- Home Page ----------
function Home() {
  const userId = useSelector((s: RootState) => s.auth.userId);
  return (
    <div style={{ padding: 48 }}>
      {!userId ? (
        <>
          <Title>Welcome to Miftah</Title>
          <Paragraph>Your secure secret manager.</Paragraph>
        <Image src="/logo.png" width={400} contentEditable={false}/>
        </>
      ) : (
        <SecretsTable />
      )}
    </div>
  );
}

// ---------- App Shell ----------
function AppShell() {
  const dispatch = useDispatch();
  const userId = useSelector((s: RootState) => s.auth.userId);
  const [authDrawer, setAuthDrawer] = React.useState<"login" | "signup" | null>(null);

  const logout = async () => { try { await authApi.logout(); dispatch(clearUser()); message.success("Logged out"); } catch { message.error("Logout failed"); } };

  return (
    <>
        
    <Layout style={{ minHeight: "100vh" }}>
        <AuthLoader />
      <Header style={{ color: "white", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ fontWeight: 700 }}>
            <Avatar size={48} src="/logo.png"  shape="square"/>
             Miftah
             </div>
        <div>
          {userId ? (
              <Button icon={<LogoutOutlined />} onClick={logout}>Logout</Button>
            ) : (
                <Space>
              <Button onClick={() => setAuthDrawer("login")}>Login</Button>
              <Button onClick={() => setAuthDrawer("signup")}>Sign up</Button>
            </Space>
          )}
        </div>
      </Header>
      <Layout>
        {userId && (
            <Sider width={220} style={{ background: "#fff" }}>
            <Menu mode="inline" defaultSelectedKeys={["home"]} style={{ height: "100%" }}>
              <Menu.Item key="home">Secrets</Menu.Item>
            </Menu>
          </Sider>
        )}
        <Content>
          <Home />
        </Content>
      </Layout>
      {authDrawer && <AuthDrawer type={authDrawer} open={true} onClose={() => setAuthDrawer(null)} />}
    </Layout>
    </>
  );
}

// ---------- App ----------
export default function App() {
  return (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AppShell />
        </BrowserRouter>
      </QueryClientProvider>
    </Provider>
  );
}
