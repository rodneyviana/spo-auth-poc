import React, { useState, useEffect } from 'react';
import { 
    Tree, 
    TreeItem, 
    TreeItemLayout,
    Card,
    CardHeader,
    Text,
    Spinner,
    Button,
    Switch
} from '@fluentui/react-components';
import { useMsal } from '@azure/msal-react';

interface DriveItem {
    id: string;
    name: string;
    folder?: { childCount: number };
    file?: { mimeType: string };
    size?: number;
    createdDateTime?: string;
    lastModifiedDateTime?: string;
    webUrl?: string;
    driveType?: string; // Only Drives have driveType
}

const FileExplorer: React.FC = () => {
    const { instance, accounts } = useMsal();
    
    // State to hold drives or drive contents
    const [drives, setDrives] = useState<DriveItem[]>([]);
    const [currentDrive, setCurrentDrive] = useState<DriveItem | null>(null);
    const [path, setPath] = useState<string>("/");
    const [items, setItems] = useState<DriveItem[]>([]);
    
    const [loading, setLoading] = useState<boolean>(false);
    const [selectedItem, setSelectedItem] = useState<DriveItem | null>(null);
    const [isAppOnly, setIsAppOnly] = useState<boolean>(true);

    const API_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:8000";

    const fetchDrives = async () => {
        setLoading(true);
        try {
            const response = await instance.acquireTokenSilent({
                scopes: ["User.Read", "Sites.Read.All"],
                account: accounts[0]
            });

            const res = await fetch(`${API_URL}/api/drives`, {
                headers: { 
                    'Authorization': `Bearer ${response.accessToken}`,
                    'X-Auth-Mode': isAppOnly ? 'app-only' : 'delegated'
                }
            });

            if (!res.ok) throw new Error("Failed to fetch document libraries (drives)");
            const data = await res.json();
            setDrives(data.value || []);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const fetchFolderContents = async (driveId: string, folderPath: string) => {
        setLoading(true);
        try {
            const response = await instance.acquireTokenSilent({
                scopes: ["User.Read", "Sites.Read.All"],
                account: accounts[0]
            });

            const res = await fetch(`${API_URL}/api/drives/${driveId}/contents?path=${encodeURIComponent(folderPath)}`, {
                headers: { 
                    'Authorization': `Bearer ${response.accessToken}`,
                    'X-Auth-Mode': isAppOnly ? 'app-only' : 'delegated'
                }
            });

            if (!res.ok) throw new Error("Failed to fetch folder contents");

            const data = await res.json();
            setItems(data.value || []);
        } catch (error) {
            console.error("Error fetching folder contents:", error);
        } finally {
            setLoading(false);
        }
    };

    // Load drives initially
    useEffect(() => {
        if (accounts.length > 0 && !currentDrive) {
            fetchDrives();
        }
    }, [accounts, currentDrive, isAppOnly]);

    // Load folder contents when drive or path changes
    useEffect(() => {
        if (accounts.length > 0 && currentDrive) {
            fetchFolderContents(currentDrive.id, path);
        }
    }, [path, currentDrive, accounts, isAppOnly]);

    const handleDriveClick = (drive: DriveItem) => {
        setCurrentDrive(drive);
        setSelectedItem(null);
        setPath("/"); // Reset path when selecting a new drive
    };

    const handleItemClick = (item: DriveItem) => {
        setSelectedItem(item);
        if (item.folder) {
            setPath(path === "/" ? `/${item.name}` : `${path}/${item.name}`);
        }
    };

    const handleUpDirectory = () => {
        if (path === "/") {
            // Unselect drive
            setCurrentDrive(null);
            setSelectedItem(null);
            return;
        }
        const parts = path.split('/').filter(Boolean);
        parts.pop();
        setPath("/" + parts.join('/'));
    }

    return (
        <div>
            <div style={{ marginBottom: '1rem', padding: '1rem', backgroundColor: '#f5f5f5', borderRadius: '4px', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <Switch 
                    checked={isAppOnly} 
                    onChange={(ev, data) => setIsAppOnly(data.checked)}
                    label={isAppOnly ? "Backend Mode: App-Only Flow" : "Backend Mode: Delegated Flow"} 
                />
                <Text size={200} style={{ color: '#666' }}>
                    {isAppOnly 
                        ? "(Server acquires its own access token using Client Credentials to call Microsoft Graph)" 
                        : "(Server passes through your front-end access token to call Microsoft Graph On-Behalf-Of you)"}
                </Text>
            </div>

            <div style={{ display: 'flex', gap: '2rem', marginTop: '1rem' }}>
                <div style={{ flex: 1, minWidth: '300px', borderRight: '1px solid #ccc', paddingRight: '1rem' }}>
                <div style={{ marginBottom: '1rem' }}>
                    <Text weight="semibold">
                        {currentDrive ? `Library: ${currentDrive.name} | Path: ${path}` : "Select a Document Library"}
                    </Text>
                    
                    {currentDrive && (
                        <div style={{ marginTop: '0.5rem', cursor: 'pointer', color: 'blue' }} onClick={handleUpDirectory}>
                            ⬆ {path === "/" ? "Back to Libraries" : "Up one level"}
                        </div>
                    )}
                </div>

                {loading ? (
                    <Spinner label="Loading items..." />
                ) : (
                    <Tree aria-label="File Explorer">
                        {!currentDrive ? (
                            // Show Drives list
                            drives.map(drive => (
                                <TreeItem key={drive.id} itemType="branch" onClick={() => handleDriveClick(drive)}>
                                    <TreeItemLayout>
                                        📚 {drive.name}
                                    </TreeItemLayout>
                                </TreeItem>
                            ))
                        ) : (
                            // Show folder contents
                            items.map(item => (
                                <TreeItem key={item.id} itemType={item.folder ? "branch" : "leaf"} onClick={() => handleItemClick(item)}>
                                    <TreeItemLayout>
                                        {item.folder ? '📁' : '📄'} {item.name}
                                    </TreeItemLayout>
                                </TreeItem>
                            ))
                        )}
                        {!currentDrive && drives.length === 0 && <Text>No document libraries found on this site.</Text>}
                        {currentDrive && items.length === 0 && <Text>No items found in this folder.</Text>}
                    </Tree>
                )}
            </div>

            <div style={{ flex: 1 }}>
                {selectedItem ? (
                    <Card>
                        <CardHeader header={<Text weight="semibold" size={400}>{selectedItem.name}</Text>} />
                        <div style={{ padding: '1rem' }}>
                            <Text block style={{ marginBottom: '0.5rem' }}>
                                <strong>Type:</strong> {selectedItem.folder ? "Folder" : "File"}
                            </Text>
                            {selectedItem.size !== undefined && (
                                <Text block style={{ marginBottom: '0.5rem' }}>
                                    <strong>Size:</strong> {(selectedItem.size / 1024).toFixed(2)} KB
                                </Text>
                            )}
                            <Text block style={{ marginBottom: '0.5rem' }}>
                                <strong>Created:</strong> {selectedItem.createdDateTime ? new Date(selectedItem.createdDateTime).toLocaleString() : 'N/A'}
                            </Text>
                            <Text block style={{ marginBottom: '0.5rem' }}>
                                <strong>Modified:</strong> {selectedItem.lastModifiedDateTime ? new Date(selectedItem.lastModifiedDateTime).toLocaleString() : 'N/A'}
                            </Text>
                            {selectedItem.webUrl && (
                                <a href={selectedItem.webUrl} target="_blank" rel="noreferrer">Open in SharePoint</a>
                            )}
                        </div>
                    </Card>
                ) : (
                    <Text>
                        {currentDrive ? "Select an item to view its details." : "Select a library from the left to explore."}
                    </Text>
                )}
            </div>
        </div>
        </div>
    );
};

export default FileExplorer;
