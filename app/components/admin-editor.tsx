"use client";

import { FormEvent } from "react";
import { X } from "lucide-react";
import { Category } from "../lib/types";

type EditorKind = "employee" | "category" | "dish" | "setmeal";
type EditorState = { kind: EditorKind; mode: "create" | "edit"; record?: Record<string, unknown> };

export function EditorModal({ editor, form, setForm, categories, saving, onClose, onSubmit }: { editor: EditorState; form: Record<string, string | number>; setForm: (value: Record<string, string | number>) => void; categories: Category[]; saving: boolean; onClose: () => void; onSubmit: (event: FormEvent) => void }) {
  const label = editor.kind === "employee" ? "员工" : editor.kind === "category" ? "分类" : editor.kind === "dish" ? "菜品" : "套餐";
  const categoryList = categories.filter((category) => editor.kind === "dish" ? category.type === 1 : editor.kind === "setmeal" ? category.type === 2 : true);
  const set = (key: string, value: string | number) => setForm({ ...form, [key]: value });
  return (
    <div className="modal-backdrop admin-modal-backdrop">
      <form className="editor-modal" onSubmit={onSubmit}>
        <div className="editor-head"><div><p className="eyebrow">{editor.mode === "create" ? "NEW ITEM" : "EDIT ITEM"}</p><h2>{editor.mode === "create" ? `新增${label}` : `编辑${label}`}</h2></div><button type="button" className="icon-button" onClick={onClose}><X size={18} /></button></div>
        <div className="editor-body">
          {editor.kind === "employee" && <><label>姓名<input value={String(form.name || "")} onChange={(event) => set("name", event.target.value)} placeholder="员工姓名" /></label><label>用户名<input value={String(form.username || "")} onChange={(event) => set("username", event.target.value)} placeholder="登录用户名" /></label><label>{editor.mode === "create" ? "初始密码" : "新密码（不改请留空）"}<input type="password" value={String(form.password || "")} onChange={(event) => set("password", event.target.value)} placeholder="至少 6 位" /></label><label>手机号<input value={String(form.phone || "")} onChange={(event) => set("phone", event.target.value)} placeholder="11 位手机号" /></label></>}
          {editor.kind === "category" && <><label>分类名称<input value={String(form.name || "")} onChange={(event) => set("name", event.target.value)} placeholder="例如：夜宵小食" /></label><label>分类类型<select value={Number(form.type || 1)} onChange={(event) => set("type", Number(event.target.value))}><option value={1}>菜品分类</option><option value={2}>套餐分类</option></select></label><label>排序<input type="number" value={Number(form.sort || 0)} onChange={(event) => set("sort", Number(event.target.value))} /></label></>}
          {(editor.kind === "dish" || editor.kind === "setmeal") && <><label className="wide">名称<input value={String(form.name || "")} onChange={(event) => set("name", event.target.value)} placeholder={`${label}名称`} /></label><label>分类<select value={Number(form.categoryId || 0)} onChange={(event) => set("categoryId", Number(event.target.value))}><option value={0}>请选择</option>{categoryList.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label><label>价格（元）<input type="number" step="0.01" value={String(form.price || "")} onChange={(event) => set("price", event.target.value)} placeholder="32.00" /></label><label className="wide">图片地址<input value={String(form.image || "")} onChange={(event) => set("image", event.target.value)} placeholder="https://..." /></label><label className="wide">描述<textarea rows={3} value={String(form.description || "")} onChange={(event) => set("description", event.target.value)} placeholder="用一句话让人想点它" /></label>{editor.kind === "dish" && <><label>标签<input value={String(form.tag || "")} onChange={(event) => set("tag", event.target.value)} placeholder="店长推荐" /></label><label>排序<input type="number" value={Number(form.sort || 0)} onChange={(event) => set("sort", Number(event.target.value))} /></label></>}</>}
          <label>状态<select value={Number(form.status ?? 1)} onChange={(event) => set("status", Number(event.target.value))}><option value={1}>启用 / 在售</option><option value={0}>停用 / 停售</option></select></label>
        </div>
        <div className="editor-footer"><button type="button" className="admin-secondary" onClick={onClose}>取消</button><button type="submit" className="admin-primary" disabled={saving}>{saving ? "保存中…" : "保存"}</button></div>
      </form>
    </div>
  );
}
