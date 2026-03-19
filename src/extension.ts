import * as vscode from 'vscode';
import { SkillInfo } from './skillParser';
import { SkillsTreeProvider } from './skillsTreeProvider';

export function activate(context: vscode.ExtensionContext) {
  const provider = new SkillsTreeProvider();

  context.subscriptions.push(
    vscode.window.registerTreeDataProvider('skillsView', provider),

    vscode.commands.registerCommand('skills-sidebar.refresh', () => provider.refresh()),

    vscode.commands.registerCommand('skills-sidebar.invokeSkill', async (skill: SkillInfo) => {
      const query = `/${skill.name}`;
      try {
        await vscode.commands.executeCommand('workbench.action.chat.open', { query });
      } catch {
        // Fallback: copy to clipboard if the chat command isn't available
        await vscode.env.clipboard.writeText(query);
        vscode.window.showInformationMessage(`Copied "${query}" to clipboard — paste it in chat.`);
      }
    }),

    vscode.commands.registerCommand('skills-sidebar.openSkillFile', (skill: SkillInfo) => {
      vscode.window.showTextDocument(vscode.Uri.file(skill.filePath));
    }),
  );

  // Auto-refresh when SKILL.md files change anywhere in the workspace
  const watcher = vscode.workspace.createFileSystemWatcher('**/SKILL.md');
  watcher.onDidCreate(() => provider.refresh());
  watcher.onDidDelete(() => provider.refresh());
  watcher.onDidChange(() => provider.refresh());
  context.subscriptions.push(watcher);
}

export function deactivate() {}
