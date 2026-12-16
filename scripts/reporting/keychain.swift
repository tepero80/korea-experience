import Foundation
import Security

// Only the reporting CLI calls this helper. Credentials travel on private pipes.
let args = CommandLine.arguments
guard args.count == 3, ["oauth", "desktop"].contains(args[2]) else { exit(2) }
let query: [String: Any] = [
    kSecClass as String: kSecClassGenericPassword,
    kSecAttrService as String: "com.koreaexperience.reporting",
    kSecAttrAccount as String: args[2]
]
switch args[1] {
case "read", "exists":
    var lookup = query
    let read = args[1] == "read"
    lookup[kSecReturnData as String] = read
    lookup[kSecMatchLimit as String] = kSecMatchLimitOne
    var item: CFTypeRef?
    let status = SecItemCopyMatching(lookup as CFDictionary, &item)
    if status == errSecItemNotFound { exit(44) }
    guard status == errSecSuccess else { exit(1) }
    if read {
        guard let data = item as? Data else { exit(1) }
        FileHandle.standardOutput.write(data)
    }
case "save":
    let input = FileHandle.standardInput.readDataToEndOfFile()
    guard (try? JSONSerialization.jsonObject(with: input)) is [String: Any] else { exit(2) }
    let value = [kSecValueData as String: input]
    var status = SecItemUpdate(query as CFDictionary, value as CFDictionary)
    if status == errSecItemNotFound {
        status = SecItemAdd(query.merging(value) { _, new in new } as CFDictionary, nil)
    }
    guard status == errSecSuccess else { exit(1) }
default:
    exit(2)
}
