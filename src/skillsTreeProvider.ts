import * as vscode from 'vscode';
import * as path from 'path';
import * as os from 'os';
import { SkillInfo, discoverSkills } from './skillParser';

interface SkillSource {
  label: string;
  dir: string;
}

type TreeElement = SkillSource | SkillInfo;

export class SkillsTreeProvider implements vscode.TreeDataProvider<TreeElement> {
  private _onDidChangeTreeData = new vscode.EventEmitter<TreeElement | undefined>();
  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  private sources: SkillSource[] = [];
  private cache = new Map<string, SkillInfo[]>();

  constructor() {
    this.buildSources();
  }

  refresh(): void {
    this.cache.clear();
    this.buildSources();
    this._onDidChangeTreeData.fire(undefined);
  }

  private buildSources(): void {
    const home = os.homedir();
    this.sources = [];

    for (const folder of vscode.workspace.workspaceFolders ?? []) {
      this.sources.push({
        label: 'Workspace Skills',
        dir: path.join(folder.uri.fsPath, '.claude', 'skills'),
      });
    }

    this.sources.push(
      { label: 'User Skills', dir: path.join(home, '.cursor', 'skills') },
      { label: 'User Meta Skills', dir: path.join(home, '.cursor', 'skills-cursor') },
    );
  }

  private getSkillsForSource(source: SkillSource): SkillInfo[] {
    if (!this.cache.has(source.dir)) {
      this.cache.set(source.dir, discoverSkills(source.dir));
    }
    return this.cache.get(source.dir)!;
  }

  getTreeItem(element: TreeElement): vscode.TreeItem {
    if (isSource(element)) {
      const skills = this.getSkillsForSource(element);
      const item = new vscode.TreeItem(
        `${element.label} (${skills.length})`,
        skills.length > 0
          ? vscode.TreeItemCollapsibleState.Expanded
          : vscode.TreeItemCollapsibleState.None,
      );
      item.iconPath = new vscode.ThemeIcon('folder');
      item.contextValue = 'skillGroup';
      return item;
    }

    const item = new vscode.TreeItem(element.name, vscode.TreeItemCollapsibleState.None);
    item.description = element.argumentHint ? `(${element.argumentHint})` : undefined;
    item.tooltip = element.description || element.name;
    item.iconPath = new vscode.ThemeIcon('play');
    item.contextValue = 'skill';
    item.command = {
      command: 'skills-sidebar.invokeSkill',
      title: 'Invoke Skill',
      arguments: [element],
    };
    return item;
  }

  getChildren(element?: TreeElement): TreeElement[] {
    if (!element) {
      return this.sources.filter(s => this.getSkillsForSource(s).length > 0);
    }
    if (isSource(element)) {
      return this.getSkillsForSource(element);
    }
    return [];
  }
}

function isSource(el: TreeElement): el is SkillSource {
  return 'dir' in el;
}
