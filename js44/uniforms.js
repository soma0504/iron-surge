// What people aboard wear when it is not one of the player's skins. Numbers are the dyes of the suit (crew1.json).
// plain(cloth, dark cloth, plates, straps, trim, accent)
const plain=(id,cloth,shade,plate,strap,trim,glow,visor,more={})=>({id,kind:'suit',pal:{0:'20252a',1:cloth,2:shade,3:'121517',4:strap,5:trim,6:plate,7:'8b9296',8:trim,9:glow,10:'5f686d',11:'22282d',13:'22272b',15:shade,...more},visor})
const BLUE=['0c141c','15293c','234d70','5a9bc6','bfe0f2','3a6a8c','233c50','0e161e'],AMBER=['150f08','33230f','6e4a18','d0902c','ffdf96','86602a','4e3c20','1a120a'],GREEN=['0a1410','12302a','1f5a4c','56b49a','c6f0e0','2f7a68','21463e','0c1613'],RED=['140708','340c0d','7a1a16','dc4a2c','ffc09a','8a2a20','4a1a18','180a0a'],PALE=['16191c','2c343a','55636c','a8bcc6','eef6fa','6e828c','424e55','181c1f'],GOLD=['161006','3a2a0c','80601a','e6b83c','fff0b0','94742a','544420','1c150a']
const LOOKS=[
 plain('n-jin','8f1420','5e0d16','c9c2b4','2a2022','d9a441','ffb04a',RED),
 plain('n-bridge','35566b','253e4e','d6d9d4','2b343b','e0a23c','7fe6ff',BLUE),
 plain('n-mori','35566b','253e4e','e4e4dc','2b343b','4fb08c','8dffce',GREEN),
 plain('n-take','35566b','253e4e','c9c6ba','4a3a28','c98a3a','ffd07a',AMBER),
 plain('n-staff','28324a','1b2236','d9d2be','3a2f22','c9a24a','9fd8ff',AMBER),
 plain('n-med','e6ebe8','b9c6c0','f4f6f3','3a5a50','3f9d7c','7dffc8',GREEN),
 plain('n-cook','efe8d8','c9bda4','f6f2e8','7a3a1c','d8622a','ffd07a',AMBER),
 plain('n-garan','4a4634','312e22','b9964a','1d1a14','d0a040','ffcf4a',GOLD),
 plain('n-hama','1f3550','142338','e2ddd0','4a3a28','c9a24a','9fd8ff',PALE),
 plain('n-mio','d9bd72','ab9150','f7f3e6','8a5a2a','e8794a','fff0b0',BLUE),
 plain('n-ev1','6f7f86','505d63','c9ccc6','3f342a','a8683a','d8f0ff',PALE),
 plain('n-ev2','8a5a4a','643f34','d6cbb8','33302c','d8a04a','ffe0b0',AMBER),
 plain('n-ev3','5a7a5c','405a44','d2d6c6','39322a','c9b24a','d0ffd8',GREEN),
 plain('n-ev4','7a6a94','58496e','d8d2dc','34303a','c98ab0','f0dcff',BLUE)
]
const table=new Map(LOOKS.map(q=>[q.id,q]))
export const uniform=id=>table.get(id)||null
