/*
   Licensed to the Apache Software Foundation (ASF) under one or more
   contributor license agreements.  See the NOTICE file distributed with
   this work for additional information regarding copyright ownership.
   The ASF licenses this file to You under the Apache License, Version 2.0
   (the "License"); you may not use this file except in compliance with
   the License.  You may obtain a copy of the License at

       http://www.apache.org/licenses/LICENSE-2.0

   Unless required by applicable law or agreed to in writing, software
   distributed under the License is distributed on an "AS IS" BASIS,
   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   See the License for the specific language governing permissions and
   limitations under the License.
*/
var showControllersOnly = false;
var seriesFilter = "";
var filtersOnlySampleSeries = true;

/*
 * Add header in statistics table to group metrics by category
 * format
 *
 */
function summaryTableHeader(header) {
    var newRow = header.insertRow(-1);
    newRow.className = "tablesorter-no-sort";
    var cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 1;
    cell.innerHTML = "Requests";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 3;
    cell.innerHTML = "Executions";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 7;
    cell.innerHTML = "Response Times (ms)";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 1;
    cell.innerHTML = "Throughput";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 2;
    cell.innerHTML = "Network (KB/sec)";
    newRow.appendChild(cell);
}

/*
 * Populates the table identified by id parameter with the specified data and
 * format
 *
 */
function createTable(table, info, formatter, defaultSorts, seriesIndex, headerCreator) {
    var tableRef = table[0];

    // Create header and populate it with data.titles array
    var header = tableRef.createTHead();

    // Call callback is available
    if(headerCreator) {
        headerCreator(header);
    }

    var newRow = header.insertRow(-1);
    for (var index = 0; index < info.titles.length; index++) {
        var cell = document.createElement('th');
        cell.innerHTML = info.titles[index];
        newRow.appendChild(cell);
    }

    var tBody;

    // Create overall body if defined
    if(info.overall){
        tBody = document.createElement('tbody');
        tBody.className = "tablesorter-no-sort";
        tableRef.appendChild(tBody);
        var newRow = tBody.insertRow(-1);
        var data = info.overall.data;
        for(var index=0;index < data.length; index++){
            var cell = newRow.insertCell(-1);
            cell.innerHTML = formatter ? formatter(index, data[index]): data[index];
        }
    }

    // Create regular body
    tBody = document.createElement('tbody');
    tableRef.appendChild(tBody);

    var regexp;
    if(seriesFilter) {
        regexp = new RegExp(seriesFilter, 'i');
    }
    // Populate body with data.items array
    for(var index=0; index < info.items.length; index++){
        var item = info.items[index];
        if((!regexp || filtersOnlySampleSeries && !info.supportsControllersDiscrimination || regexp.test(item.data[seriesIndex]))
                &&
                (!showControllersOnly || !info.supportsControllersDiscrimination || item.isController)){
            if(item.data.length > 0) {
                var newRow = tBody.insertRow(-1);
                for(var col=0; col < item.data.length; col++){
                    var cell = newRow.insertCell(-1);
                    cell.innerHTML = formatter ? formatter(col, item.data[col]) : item.data[col];
                }
            }
        }
    }

    // Add support of columns sort
    table.tablesorter({sortList : defaultSorts});
}

$(document).ready(function() {

    // Customize table sorter default options
    $.extend( $.tablesorter.defaults, {
        theme: 'blue',
        cssInfoBlock: "tablesorter-no-sort",
        widthFixed: true,
        widgets: ['zebra']
    });

    var data = {"OkPercent": 1.3617090671885193, "KoPercent": 98.63829093281149};
    var dataset = [
        {
            "label" : "FAIL",
            "data" : data.KoPercent,
            "color" : "#FF6347"
        },
        {
            "label" : "PASS",
            "data" : data.OkPercent,
            "color" : "#9ACD32"
        }];
    $.plot($("#flot-requests-summary"), dataset, {
        series : {
            pie : {
                show : true,
                radius : 1,
                label : {
                    show : true,
                    radius : 3 / 4,
                    formatter : function(label, series) {
                        return '<div style="font-size:8pt;text-align:center;padding:2px;color:white;">'
                            + label
                            + '<br/>'
                            + Math.round10(series.percent, -2)
                            + '%</div>';
                    },
                    background : {
                        opacity : 0.5,
                        color : '#000'
                    }
                }
            }
        },
        legend : {
            show : true
        }
    });

    // Creates APDEX table
    createTable($("#apdexTable"), {"supportsControllersDiscrimination": true, "overall": {"data": [0.007366217990807617, 500, 1500, "Total"], "isController": false}, "titles": ["Apdex", "T (Toleration threshold)", "F (Frustration threshold)", "Label"], "items": [{"data": [0.009860312243221035, 500, 1500, "Skenario 4: Transaksi Lintas-Tabel (Booking ACID)"], "isController": true}, {"data": [0.007413509060955519, 500, 1500, "04_POST_Booking_ACID"], "isController": false}, {"data": [0.010300850228907784, 500, 1500, "Skenario 2: Pencarian & Filter Pembayaran (1M Baris)"], "isController": true}, {"data": [0.010816326530612244, 500, 1500, "Skenario 1: Login Multi-Role"], "isController": true}, {"data": [0.0, 500, 1500, "03_GET_Laporan_Ringkasan"], "isController": false}, {"data": [0.008387888707037643, 500, 1500, "01_POST_Login"], "isController": false}, {"data": [0.0066469719350073855, 500, 1500, "02_GET_Pembayaran_Paginasi"], "isController": false}, {"data": [0.003304419661296985, 500, 1500, "Skenario 3: Laporan & Agregasi"], "isController": true}]}, function(index, item){
        switch(index){
            case 0:
                item = item.toFixed(3);
                break;
            case 1:
            case 2:
                item = formatDuration(item);
                break;
        }
        return item;
    }, [[0, 0]], 3);

    // Create statistics table
    createTable($("#statisticsTable"), {"supportsControllersDiscrimination": true, "overall": {"data": ["Total", 12264, 12097, 98.63829093281149, 467.8492335290281, 0, 60007, 213.0, 623.0, 753.0, 1082.4000000000015, 72.77949545721593, 17.90106885055101, 19.439747793515483], "isController": false}, "titles": ["Label", "#Samples", "FAIL", "Error %", "Average", "Min", "Max", "Median", "90th pct", "95th pct", "99th pct", "Transactions/s", "Received", "Sent"], "items": [{"data": ["Skenario 4: Transaksi Lintas-Tabel (Booking ACID)", 1217, 1204, 98.93179950698439, 205.07559572719828, 0, 1879, 138.0, 473.0, 668.0999999999999, 827.7799999999982, 10.230845536930243, 2.4692038913151304, 3.3604852637364027], "isController": true}, {"data": ["04_POST_Booking_ACID", 1214, 1204, 99.17627677100494, 204.6309719934105, 7, 1879, 138.0, 469.0, 661.0, 803.5499999999997, 10.246801039873054, 2.479166073192039, 3.374043384841656], "isController": false}, {"data": ["Skenario 2: Pencarian & Filter Pembayaran (1M Baris)", 6116, 6031, 98.61020274689339, 293.8633093525189, 0, 16455, 221.0, 629.3000000000002, 747.0, 1032.83, 50.83829995926951, 13.227091502809573, 14.457838034483762], "isController": true}, {"data": ["Skenario 1: Login Multi-Role", 2450, 2417, 98.65306122448979, 283.1351020408161, 0, 1671, 219.0, 610.9000000000001, 759.4499999999998, 1007.3699999999972, 20.368461308237173, 4.207985437069768, 5.476492093711549], "isController": true}, {"data": ["03_GET_Laporan_Ringkasan", 2413, 2402, 99.54413593037712, 999.3609614587656, 7, 60007, 221.0, 649.5999999999999, 771.2999999999997, 51408.2200000003, 14.365061883472142, 3.2891872845687207, 2.7545972625716617], "isController": false}, {"data": ["01_POST_Login", 2444, 2417, 98.89525368248772, 281.3436988543368, 5, 1671, 219.0, 603.0, 747.0, 974.1000000000004, 20.384163073304585, 4.2215678483406585, 5.494168953351626], "isController": false}, {"data": ["02_GET_Pembayaran_Paginasi", 6093, 6031, 98.98243886427048, 292.87936976858765, 5, 16455, 221.0, 621.6000000000004, 741.0, 997.0600000000004, 50.88737628930555, 13.289838301770576, 14.526423260220486], "isController": false}, {"data": ["Skenario 3: Laporan & Agregasi", 2421, 2402, 99.21520033044196, 999.9958694754242, 0, 60007, 220.0, 655.8000000000002, 777.8000000000002, 51586.86000000048, 14.383402943220908, 3.2825041290644554, 2.7490003171062094], "isController": true}]}, function(index, item){
        switch(index){
            // Errors pct
            case 3:
                item = item.toFixed(2) + '%';
                break;
            // Mean
            case 4:
            // Mean
            case 7:
            // Median
            case 8:
            // Percentile 1
            case 9:
            // Percentile 2
            case 10:
            // Percentile 3
            case 11:
            // Throughput
            case 12:
            // Kbytes/s
            case 13:
            // Sent Kbytes/s
                item = item.toFixed(2);
                break;
        }
        return item;
    }, [[0, 0]], 0, summaryTableHeader);

    // Create error table
    createTable($("#errorsTable"), {"supportsControllersDiscrimination": false, "titles": ["Type of error", "Number of errors", "% in errors", "% in all samples"], "items": [{"data": ["422", 3, 0.024799537075307927, 0.02446183953033268], "isController": false}, {"data": ["500", 40, 0.33066049433743905, 0.32615786040443573], "isController": false}, {"data": ["500/Internal Server Error", 11536, 95.36248656691741, 94.06392694063926], "isController": false}, {"data": ["422/Unprocessable Entity", 498, 4.116723154501116, 4.060665362035225], "isController": false}, {"data": ["Non HTTP response code: java.net.SocketTimeoutException/Non HTTP response message: Read timed out", 20, 0.16533024716871952, 0.16307893020221786], "isController": false}]}, function(index, item){
        switch(index){
            case 2:
            case 3:
                item = item.toFixed(2) + '%';
                break;
        }
        return item;
    }, [[1, 1]]);

        // Create top5 errors by sampler
    createTable($("#top5ErrorsBySamplerTable"), {"supportsControllersDiscrimination": false, "overall": {"data": ["Total", 12264, 12097, "500/Internal Server Error", 11536, "422/Unprocessable Entity", 498, "500", 40, "Non HTTP response code: java.net.SocketTimeoutException/Non HTTP response message: Read timed out", 20, "422", 3], "isController": false}, "titles": ["Sample", "#Samples", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors"], "items": [{"data": ["Skenario 4: Transaksi Lintas-Tabel (Booking ACID)", 6, 3, "422", 3, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["04_POST_Booking_ACID", 1214, 1204, "500/Internal Server Error", 706, "422/Unprocessable Entity", 498, "", "", "", "", "", ""], "isController": false}, {"data": ["Skenario 2: Pencarian & Filter Pembayaran (1M Baris)", 48, 21, "500", 21, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["Skenario 1: Login Multi-Role", 19, 11, "500", 11, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["03_GET_Laporan_Ringkasan", 2413, 2402, "500/Internal Server Error", 2382, "Non HTTP response code: java.net.SocketTimeoutException/Non HTTP response message: Read timed out", 20, "", "", "", "", "", ""], "isController": false}, {"data": ["01_POST_Login", 2444, 2417, "500/Internal Server Error", 2417, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["02_GET_Pembayaran_Paginasi", 6093, 6031, "500/Internal Server Error", 6031, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["Skenario 3: Laporan & Agregasi", 27, 8, "500", 8, "", "", "", "", "", "", "", ""], "isController": false}]}, function(index, item){
        return item;
    }, [[0, 0]], 0);

});
